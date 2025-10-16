import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, orderBy, where } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { Category, Reminder } from '../types';

export class FirebaseService {
  // Categories
  static async addCategory(category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      console.log('FirebaseService: Adding category to Firestore:', category);
      const categoryData = {
        ...category,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      console.log('FirebaseService: Category data to save:', categoryData);
      const docRef = await addDoc(collection(db, 'categories'), categoryData);
      console.log('FirebaseService: Category saved with ID:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('FirebaseService: Error adding category:', error);
      throw new Error('Failed to add category');
    }
  }

  static async getCategories(): Promise<Category[]> {
    try {
      const q = query(collection(db, 'categories'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt.toDate(),
        updatedAt: doc.data().updatedAt.toDate(),
      })) as Category[];
    } catch (error) {
      console.error('Error getting categories:', error);
      return [];
    }
  }

  static async updateCategory(categoryId: string, updates: Partial<Category>): Promise<void> {
    try {
      const categoryRef = doc(db, 'categories', categoryId);
      await updateDoc(categoryRef, {
        ...updates,
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error('Error updating category:', error);
      throw new Error('Failed to update category');
    }
  }

  static async deleteCategory(categoryId: string): Promise<void> {
    try {
      const categoryRef = doc(db, 'categories', categoryId);
      await deleteDoc(categoryRef);
    } catch (error) {
      console.error('Error deleting category:', error);
      throw new Error('Failed to delete category');
    }
  }

  // Reminders
  static async addReminder(reminder: Omit<Reminder, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const reminderData = {
        ...reminder,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      const docRef = await addDoc(collection(db, 'reminders'), reminderData);
      return docRef.id;
    } catch (error) {
      console.error('Error adding reminder:', error);
      throw new Error('Failed to add reminder');
    }
  }

  static async getReminders(): Promise<Reminder[]> {
    try {
      const q = query(collection(db, 'reminders'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt.toDate(),
        updatedAt: doc.data().updatedAt.toDate(),
        completedAt: doc.data().completedAt ? doc.data().completedAt.toDate() : undefined,
      })) as Reminder[];
    } catch (error) {
      console.error('Error getting reminders:', error);
      return [];
    }
  }

  static async getRemindersByCategory(categoryId: string): Promise<Reminder[]> {
    try {
      const q = query(
        collection(db, 'reminders'),
        where('categoryId', '==', categoryId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt.toDate(),
        updatedAt: doc.data().updatedAt.toDate(),
        completedAt: doc.data().completedAt ? doc.data().completedAt.toDate() : undefined,
      })) as Reminder[];
    } catch (error) {
      console.error('Error getting reminders by category:', error);
      return [];
    }
  }

  static async updateReminder(reminderId: string, updates: Partial<Reminder>): Promise<void> {
    try {
      const reminderRef = doc(db, 'reminders', reminderId);
      await updateDoc(reminderRef, {
        ...updates,
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error('Error updating reminder:', error);
      throw new Error('Failed to update reminder');
    }
  }

  static async deleteReminder(reminderId: string): Promise<void> {
    try {
      const reminderRef = doc(db, 'reminders', reminderId);
      await deleteDoc(reminderRef);
    } catch (error) {
      console.error('Error deleting reminder:', error);
      throw new Error('Failed to delete reminder');
    }
  }
}
