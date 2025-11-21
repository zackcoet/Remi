import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { Note, User, AppState, Reminder, Category } from '../types';
import { StorageService } from '../services/storageService';
import { processNote } from '../utils/aiService';
import { generateMockReminders } from '../utils/mockReminders';
import { generateMockCategories } from '../utils/mockCategories';
import { FirebaseService } from '../services/firebaseService';
import { CategorySeedService } from '../services/categorySeedService';
import { NotificationService } from '../services/notificationService';

type AppAction = 
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_NOTES'; payload: Note[] }
  | { type: 'ADD_NOTE'; payload: Note }
  | { type: 'UPDATE_NOTE'; payload: Note }
  | { type: 'DELETE_NOTE'; payload: string }
  | { type: 'SET_REMINDERS'; payload: Reminder[] }
  | { type: 'ADD_REMINDER'; payload: Reminder }
  | { type: 'UPDATE_REMINDER'; payload: Reminder }
  | { type: 'DELETE_REMINDER'; payload: string }
  | { type: 'SET_CATEGORIES'; payload: Category[] }
  | { type: 'ADD_CATEGORY'; payload: Category }
  | { type: 'UPDATE_CATEGORY'; payload: Category }
  | { type: 'DELETE_CATEGORY'; payload: string }
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'SET_OFFLINE'; payload: boolean }
  | { type: 'SET_SYNC_ENABLED'; payload: boolean };

const initialState: AppState = {
  notes: [],
  reminders: [],
  categories: [],
  isLoading: true,
  isOffline: false,
  user: null,
};

const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_NOTES':
      return { ...state, notes: action.payload };
    case 'ADD_NOTE':
      return { ...state, notes: [action.payload, ...state.notes] };
    case 'UPDATE_NOTE':
      return {
        ...state,
        notes: state.notes.map(note =>
          note.id === action.payload.id ? action.payload : note
        ),
      };
    case 'DELETE_NOTE':
      return {
        ...state,
        notes: state.notes.filter(note => note.id !== action.payload),
      };
    case 'SET_REMINDERS':
      return { ...state, reminders: action.payload };
    case 'ADD_REMINDER':
      return { ...state, reminders: [action.payload, ...state.reminders] };
    case 'UPDATE_REMINDER':
      return {
        ...state,
        reminders: state.reminders.map(reminder =>
          reminder.id === action.payload.id ? action.payload : reminder
        ),
      };
    case 'DELETE_REMINDER':
      return {
        ...state,
        reminders: state.reminders.filter(reminder => reminder.id !== action.payload),
      };
    case 'SET_CATEGORIES':
      return { ...state, categories: action.payload };
    case 'ADD_CATEGORY':
      return { ...state, categories: [action.payload, ...state.categories] };
    case 'UPDATE_CATEGORY':
      return {
        ...state,
        categories: state.categories.map(category =>
          category.id === action.payload.id ? action.payload : category
        ),
      };
    case 'DELETE_CATEGORY':
      return {
        ...state,
        categories: state.categories.filter(category => category.id !== action.payload),
      };
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'SET_OFFLINE':
      return { ...state, isOffline: action.payload };
    case 'SET_SYNC_ENABLED':
      return { ...state, syncEnabled: action.payload };
    default:
      return state;
  }
};

interface AppContextType extends AppState {
  addNote: (content: string, isVoiceNote?: boolean) => Promise<void>;
  updateNote: (note: Note) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;
  refreshNotes: () => Promise<void>;
  addReminder: (reminder: Omit<Reminder, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateReminder: (reminder: Reminder) => Promise<void>;
  deleteReminder: (reminderId: string) => Promise<void>;
  toggleReminderComplete: (reminderId: string) => Promise<void>;
  refreshReminders: () => Promise<void>;
  addCategory: (name: string, color: string) => Promise<void>;
  updateCategory: (category: Category) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  refreshCategories: () => Promise<void>;
  setSyncEnabled: (enabled: boolean) => Promise<void>;
  syncEnabled?: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load initial data
  useEffect(() => {
    loadInitialData();
    
    // Request notification permissions and schedule reminders if enabled
    const setupNotifications = async () => {
      try {
        const { SettingsService } = await import('../services/settingsService');
        const settings = await SettingsService.loadSettings();
        
        if (settings.notifications.enabled) {
          // Request notification permissions on app start
          await NotificationService.requestPermissions();
          
          // Schedule notifications for all pending reminders
          const reminders = await StorageService.loadReminders();
          const pendingReminders = reminders.filter(r => r.status === 'pending');
          
          for (const reminder of pendingReminders) {
            try {
              await NotificationService.scheduleReminderNotification(reminder);
            } catch (error) {
              console.error(`Error scheduling notification for reminder ${reminder.id}:`, error);
            }
          }
        }
      } catch (error) {
        console.error('Error setting up notifications:', error);
      }
    };
    
    // Schedule notifications after a short delay to ensure permissions are granted
    setTimeout(setupNotifications, 1000);
  }, []);

  const loadInitialData = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      // Load notes from local storage
      const notes = await StorageService.loadNotes();
      dispatch({ type: 'SET_NOTES', payload: notes });
      
      // Load reminders from local storage
      let reminders = await StorageService.loadReminders();
      
      // If no reminders exist, load mock data for testing
      if (reminders.length === 0) {
        reminders = generateMockReminders();
        await StorageService.saveReminders(reminders);
      }
      
      dispatch({ type: 'SET_REMINDERS', payload: reminders });
      
      // Load categories from Firebase, seed if needed
      const categories = await CategorySeedService.ensureCategoriesExist();
      dispatch({ type: 'SET_CATEGORIES', payload: categories });
      
      // Load sync preference
      const syncEnabled = await StorageService.getSyncEnabled();
      dispatch({ type: 'SET_SYNC_ENABLED', payload: syncEnabled });
      
      // Check offline status (simplified)
      dispatch({ type: 'SET_OFFLINE', payload: false });
      
    } catch (error) {
      console.error('Error loading initial data:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const addNote = async (content: string, isVoiceNote: boolean = false) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      // Process note with AI
      const processedNote = await processNote(content, isVoiceNote);
      
      // Create complete note object
      const newNote: Note = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        content: processedNote.content || content,
        title: processedNote.title || 'Untitled',
        summary: processedNote.summary || content,
        tags: processedNote.tags || ['general'],
        createdAt: new Date(),
        updatedAt: new Date(),
        isVoiceNote: processedNote.isVoiceNote || isVoiceNote,
        reminder: processedNote.reminder,
      };
      
      // Save to local storage
      await StorageService.addNote(newNote);
      
      // Update state
      dispatch({ type: 'ADD_NOTE', payload: newNote });
      
      // TODO: Sync to Firebase if sync is enabled
      if (state.syncEnabled) {
        // await syncToFirebase(newNote);
      }
      
    } catch (error) {
      console.error('Error adding note:', error);
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const updateNote = async (note: Note) => {
    try {
      // Update local storage
      await StorageService.updateNote(note);
      
      // Update state
      dispatch({ type: 'UPDATE_NOTE', payload: note });
      
      // TODO: Sync to Firebase if sync is enabled
      if (state.syncEnabled) {
        // await syncToFirebase(note);
      }
      
    } catch (error) {
      console.error('Error updating note:', error);
      throw error;
    }
  };

  const deleteNote = async (noteId: string) => {
    try {
      // Delete from local storage
      await StorageService.deleteNote(noteId);
      
      // Update state
      dispatch({ type: 'DELETE_NOTE', payload: noteId });
      
      // TODO: Delete from Firebase if sync is enabled
      if (state.syncEnabled) {
        // await deleteFromFirebase(noteId);
      }
      
    } catch (error) {
      console.error('Error deleting note:', error);
      throw error;
    }
  };

  const refreshNotes = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const notes = await StorageService.loadNotes();
      dispatch({ type: 'SET_NOTES', payload: notes });
      
    } catch (error) {
      console.error('Error refreshing notes:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const addReminder = async (reminderData: Omit<Reminder, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      // Create complete reminder object
      const newReminder: Reminder = {
        ...reminderData,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      // Save to local storage
      await StorageService.addReminder(newReminder);
      
      // Schedule notification for the reminder
      if (newReminder.status === 'pending') {
        try {
          await NotificationService.scheduleReminderNotification(newReminder);
          console.log('Notification scheduled for reminder:', newReminder.id);
        } catch (notifError) {
          console.error('Error scheduling notification:', notifError);
          // Don't fail the reminder creation if notification fails
        }
      }
      
      // Update state
      dispatch({ type: 'ADD_REMINDER', payload: newReminder });
      
      // TODO: Sync to Firebase if sync is enabled
      if (state.syncEnabled) {
        // await syncReminderToFirebase(newReminder);
      }
      
    } catch (error) {
      console.error('Error adding reminder:', error);
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const updateReminder = async (reminder: Reminder) => {
    try {
      // Cancel existing notifications for this reminder
      await NotificationService.cancelReminderNotifications(reminder.id);
      
      // Update local storage
      await StorageService.updateReminder(reminder);
      
      // Reschedule notification if reminder is still pending
      if (reminder.status === 'pending') {
        try {
          await NotificationService.scheduleReminderNotification(reminder);
          console.log('Notification rescheduled for reminder:', reminder.id);
        } catch (notifError) {
          console.error('Error rescheduling notification:', notifError);
        }
      }
      
      // Update state
      dispatch({ type: 'UPDATE_REMINDER', payload: reminder });
      
      // TODO: Sync to Firebase if sync is enabled
      if (state.syncEnabled) {
        // await syncReminderToFirebase(reminder);
      }
      
    } catch (error) {
      console.error('Error updating reminder:', error);
      throw error;
    }
  };

  const deleteReminder = async (reminderId: string) => {
    try {
      // Cancel notifications for this reminder
      await NotificationService.cancelReminderNotifications(reminderId);
      
      // Delete from local storage
      await StorageService.deleteReminder(reminderId);
      
      // Update state
      dispatch({ type: 'DELETE_REMINDER', payload: reminderId });
      
      // TODO: Delete from Firebase if sync is enabled
      if (state.syncEnabled) {
        // await deleteReminderFromFirebase(reminderId);
      }
      
    } catch (error) {
      console.error('Error deleting reminder:', error);
      throw error;
    }
  };

  const toggleReminderComplete = async (reminderId: string) => {
    try {
      const reminder = state.reminders.find(r => r.id === reminderId);
      if (!reminder) return;

      const isCompleting = reminder.status !== 'done';
      const updatedReminder: Reminder = {
        ...reminder,
        status: reminder.status === 'done' ? 'pending' : 'done',
        completedAt: reminder.status === 'done' ? undefined : new Date(),
        updatedAt: new Date(),
      };

      await updateReminder(updatedReminder);

      // If marking as completed, cancel all scheduled notifications for this reminder
      if (isCompleting) {
        await NotificationService.cancelReminderNotifications(reminderId);
        console.log(`Cancelled notifications for completed reminder: ${reminderId}`);
      }
    } catch (error) {
      console.error('Error toggling reminder completion:', error);
      throw error;
    }
  };

  const refreshReminders = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const reminders = await StorageService.loadReminders();
      dispatch({ type: 'SET_REMINDERS', payload: reminders });
      
    } catch (error) {
      console.error('Error refreshing reminders:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const addCategory = async (name: string, color: string) => {
    try {
      console.log('AppContext: Starting to add category', { name, color });
      dispatch({ type: 'SET_LOADING', payload: true });
      
      // Create category object
      const newCategory: Omit<Category, 'id' | 'createdAt' | 'updatedAt'> = {
        name,
        color,
      };
      
      console.log('AppContext: Calling FirebaseService.addCategory');
      // Save to Firebase
      const categoryId = await FirebaseService.addCategory(newCategory);
      console.log('AppContext: Firebase returned categoryId:', categoryId);
      
      // Create complete category object
      const completeCategory: Category = {
        ...newCategory,
        id: categoryId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      console.log('AppContext: Dispatching ADD_CATEGORY with:', completeCategory);
      // Update state
      dispatch({ type: 'ADD_CATEGORY', payload: completeCategory });
      console.log('AppContext: Category added successfully');
      
    } catch (error) {
      console.error('AppContext: Error adding category:', error);
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const updateCategory = async (category: Category) => {
    try {
      // Update Firebase
      await FirebaseService.updateCategory(category.id, category);
      
      // Update state
      dispatch({ type: 'UPDATE_CATEGORY', payload: category });
      
    } catch (error) {
      console.error('Error updating category:', error);
      throw error;
    }
  };

  const deleteCategory = async (categoryId: string) => {
    try {
      // Delete from Firebase
      await FirebaseService.deleteCategory(categoryId);
      
      // Update state
      dispatch({ type: 'DELETE_CATEGORY', payload: categoryId });
      
    } catch (error) {
      console.error('Error deleting category:', error);
      throw error;
    }
  };

  const refreshCategories = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const categories = await FirebaseService.getCategories();
      dispatch({ type: 'SET_CATEGORIES', payload: categories });
      
    } catch (error) {
      console.error('Error refreshing categories:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const setSyncEnabled = async (enabled: boolean) => {
    try {
      await StorageService.saveSyncEnabled(enabled);
      dispatch({ type: 'SET_SYNC_ENABLED', payload: enabled });
    } catch (error) {
      console.error('Error setting sync preference:', error);
      throw error;
    }
  };

  const value: AppContextType = {
    ...state,
    addNote,
    updateNote,
    deleteNote,
    refreshNotes,
    addReminder,
    updateReminder,
    deleteReminder,
    toggleReminderComplete,
    refreshReminders,
    addCategory,
    updateCategory,
    deleteCategory,
    refreshCategories,
    setSyncEnabled,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};
