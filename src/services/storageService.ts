import AsyncStorage from '@react-native-async-storage/async-storage';
import { Note, Reminder } from '../types';

const NOTES_KEY = 'remi_notes';
const REMINDERS_KEY = 'remi_reminders';
const USER_KEY = 'remi_user';
const SYNC_KEY = 'remi_sync_enabled';

export class StorageService {
  // Notes storage
  static async saveNotes(notes: Note[]): Promise<void> {
    try {
      const notesJson = JSON.stringify(notes);
      await AsyncStorage.setItem(NOTES_KEY, notesJson);
    } catch (error) {
      console.error('Error saving notes:', error);
      throw new Error('Failed to save notes locally');
    }
  }

  static async loadNotes(): Promise<Note[]> {
    try {
      const notesJson = await AsyncStorage.getItem(NOTES_KEY);
      if (!notesJson) return [];
      
      const notes = JSON.parse(notesJson);
      // Convert date strings back to Date objects
      return notes.map((note: any) => ({
        ...note,
        createdAt: new Date(note.createdAt),
        updatedAt: new Date(note.updatedAt),
        reminder: note.reminder ? {
          ...note.reminder,
          scheduledFor: new Date(note.reminder.scheduledFor),
        } : undefined,
      }));
    } catch (error) {
      console.error('Error loading notes:', error);
      return [];
    }
  }

  static async addNote(note: Note): Promise<void> {
    try {
      const existingNotes = await this.loadNotes();
      const updatedNotes = [note, ...existingNotes];
      await this.saveNotes(updatedNotes);
    } catch (error) {
      console.error('Error adding note:', error);
      throw new Error('Failed to add note');
    }
  }

  static async updateNote(updatedNote: Note): Promise<void> {
    try {
      const existingNotes = await this.loadNotes();
      const noteIndex = existingNotes.findIndex(note => note.id === updatedNote.id);
      
      if (noteIndex === -1) {
        throw new Error('Note not found');
      }
      
      existingNotes[noteIndex] = updatedNote;
      await this.saveNotes(existingNotes);
    } catch (error) {
      console.error('Error updating note:', error);
      throw new Error('Failed to update note');
    }
  }

  static async deleteNote(noteId: string): Promise<void> {
    try {
      const existingNotes = await this.loadNotes();
      const updatedNotes = existingNotes.filter(note => note.id !== noteId);
      await this.saveNotes(updatedNotes);
    } catch (error) {
      console.error('Error deleting note:', error);
      throw new Error('Failed to delete note');
    }
  }

  // Reminders storage
  static async saveReminders(reminders: Reminder[]): Promise<void> {
    try {
      const remindersJson = JSON.stringify(reminders);
      await AsyncStorage.setItem(REMINDERS_KEY, remindersJson);
    } catch (error) {
      console.error('Error saving reminders:', error);
      throw new Error('Failed to save reminders locally');
    }
  }

  static async loadReminders(): Promise<Reminder[]> {
    try {
      const remindersJson = await AsyncStorage.getItem(REMINDERS_KEY);
      if (!remindersJson) return [];
      
      const reminders = JSON.parse(remindersJson);
      // Convert date strings back to Date objects
      return reminders.map((reminder: any) => ({
        ...reminder,
        createdAt: new Date(reminder.createdAt),
        updatedAt: new Date(reminder.updatedAt),
        completedAt: reminder.completedAt ? new Date(reminder.completedAt) : undefined,
      }));
    } catch (error) {
      console.error('Error loading reminders:', error);
      return [];
    }
  }

  static async addReminder(reminder: Reminder): Promise<void> {
    try {
      const existingReminders = await this.loadReminders();
      const updatedReminders = [reminder, ...existingReminders];
      await this.saveReminders(updatedReminders);
    } catch (error) {
      console.error('Error adding reminder:', error);
      throw new Error('Failed to add reminder');
    }
  }

  static async updateReminder(updatedReminder: Reminder): Promise<void> {
    try {
      const existingReminders = await this.loadReminders();
      const reminderIndex = existingReminders.findIndex(reminder => reminder.id === updatedReminder.id);
      
      if (reminderIndex === -1) {
        throw new Error('Reminder not found');
      }
      
      existingReminders[reminderIndex] = updatedReminder;
      await this.saveReminders(existingReminders);
    } catch (error) {
      console.error('Error updating reminder:', error);
      throw new Error('Failed to update reminder');
    }
  }

  static async deleteReminder(reminderId: string): Promise<void> {
    try {
      const existingReminders = await this.loadReminders();
      const updatedReminders = existingReminders.filter(reminder => reminder.id !== reminderId);
      await this.saveReminders(updatedReminders);
    } catch (error) {
      console.error('Error deleting reminder:', error);
      throw new Error('Failed to delete reminder');
    }
  }

  // User preferences
  static async saveSyncEnabled(enabled: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(SYNC_KEY, JSON.stringify(enabled));
    } catch (error) {
      console.error('Error saving sync preference:', error);
    }
  }

  static async getSyncEnabled(): Promise<boolean> {
    try {
      const syncJson = await AsyncStorage.getItem(SYNC_KEY);
      return syncJson ? JSON.parse(syncJson) : true; // Default to enabled
    } catch (error) {
      console.error('Error loading sync preference:', error);
      return true;
    }
  }

  // Data export/import
  static async exportData(): Promise<string> {
    try {
      const notes = await this.loadNotes();
      const user = await AsyncStorage.getItem(USER_KEY);
      const syncEnabled = await this.getSyncEnabled();
      
      const exportData = {
        notes,
        user: user ? JSON.parse(user) : null,
        syncEnabled,
        exportedAt: new Date().toISOString(),
        version: '1.0.0',
      };
      
      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('Error exporting data:', error);
      throw new Error('Failed to export data');
    }
  }

  static async importData(dataJson: string): Promise<void> {
    try {
      const data = JSON.parse(dataJson);
      
      if (data.notes && Array.isArray(data.notes)) {
        // Convert date strings back to Date objects
        const notes = data.notes.map((note: any) => ({
          ...note,
          createdAt: new Date(note.createdAt),
          updatedAt: new Date(note.updatedAt),
          reminder: note.reminder ? {
            ...note.reminder,
            scheduledFor: new Date(note.reminder.scheduledFor),
          } : undefined,
        }));
        
        await this.saveNotes(notes);
      }
      
      if (data.user) {
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
      }
      
      if (typeof data.syncEnabled === 'boolean') {
        await this.saveSyncEnabled(data.syncEnabled);
      }
    } catch (error) {
      console.error('Error importing data:', error);
      throw new Error('Failed to import data');
    }
  }

  // Clear all data
  static async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([NOTES_KEY, USER_KEY, SYNC_KEY]);
    } catch (error) {
      console.error('Error clearing data:', error);
      throw new Error('Failed to clear data');
    }
  }

  // Get storage info
  static async getStorageInfo(): Promise<{ notesCount: number; lastSync?: Date }> {
    try {
      const notes = await this.loadNotes();
      const lastSyncJson = await AsyncStorage.getItem('remi_last_sync');
      const lastSync = lastSyncJson ? new Date(lastSyncJson) : undefined;
      
      return {
        notesCount: notes.length,
        lastSync,
      };
    } catch (error) {
      console.error('Error getting storage info:', error);
      return { notesCount: 0 };
    }
  }

  // Mark last sync time
  static async markLastSync(): Promise<void> {
    try {
      await AsyncStorage.setItem('remi_last_sync', new Date().toISOString());
    } catch (error) {
      console.error('Error marking last sync:', error);
    }
  }
}
