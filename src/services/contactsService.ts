/**
 * Contacts Service
 * Manages contacts separately from memories - contacts are identity references only
 */

import { collection, addDoc, updateDoc, doc, getDoc, getDocs, query, where, serverTimestamp, orderBy } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { Contact } from '../types';
import { normalizeEntityName } from '../utils/entityNormalization';
import { sanitizeForFirestore } from '../utils/firestoreSanitizer';

export class ContactsService {
  /**
   * Save a contact to Firestore
   * @param contact - Contact data (without id, createdAt, updatedAt)
   * @returns The contact document ID
   */
  static async saveContact(contact: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      // If this is a "self" contact, ensure no other self contact exists
      if (contact.type === 'self') {
        await this.ensureOnlyOneSelf();
      }

      const contactData = {
        ...contact,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // Sanitize: remove undefined values (Firestore rejects undefined)
      const sanitizedData = sanitizeForFirestore(contactData);

      const docRef = await addDoc(collection(db, 'contacts'), sanitizedData);
      console.log('✅ Contact saved:', docRef.id, contact.name);
      return docRef.id;
    } catch (error) {
      console.error('❌ Error saving contact:', error);
      throw new Error('Failed to save contact');
    }
  }

  /**
   * Get all contacts
   * @returns Array of contacts
   */
  static async getContacts(): Promise<Contact[]> {
    try {
      const q = query(collection(db, 'contacts'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
      })) as Contact[];
    } catch (error) {
      console.error('❌ Error getting contacts:', error);
      return [];
    }
  }

  /**
   * Get the self contact
   * @returns Self contact or null
   */
  static async getSelfContact(): Promise<Contact | null> {
    try {
      const q = query(
        collection(db, 'contacts'),
        where('type', '==', 'self')
      );
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        return null;
      }

      const selfDoc = querySnapshot.docs[0];
      return {
        id: selfDoc.id,
        ...selfDoc.data(),
        createdAt: selfDoc.data().createdAt?.toDate() || new Date(),
        updatedAt: selfDoc.data().updatedAt?.toDate() || new Date(),
      } as Contact;
    } catch (error) {
      console.error('❌ Error getting self contact:', error);
      return null;
    }
  }

  /**
   * Find a contact by name (normalized)
   * @param name - Contact name to search for
   * @returns Matching contact or null
   */
  static async findContactByName(name: string): Promise<Contact | null> {
    try {
      const normalizedName = normalizeEntityName(name);
      if (!normalizedName) {
        return null;
      }

      const contacts = await this.getContacts();
      
      // Check exact name match
      for (const contact of contacts) {
        const contactNormalizedName = normalizeEntityName(contact.name);
        if (contactNormalizedName === normalizedName) {
          return contact;
        }
      }

      // Check phone/email match if name provided
      // (This could be enhanced with fuzzy matching)

      return null;
    } catch (error) {
      console.error('❌ Error finding contact by name:', error);
      return null;
    }
  }

  /**
   * Check if a contact exists (by name, phone, or email)
   * @param contact - Contact data to check
   * @returns True if duplicate exists
   */
  static async checkDuplicate(contact: {
    name: string;
    phone?: string;
    email?: string;
  }): Promise<boolean> {
    try {
      const contacts = await this.getContacts();
      const normalizedName = normalizeEntityName(contact.name);

      for (const existing of contacts) {
        const existingNormalizedName = normalizeEntityName(existing.name);

        // Check name match
        if (existingNormalizedName === normalizedName) {
          return true;
        }

        // Check phone match
        if (contact.phone && existing.phone && contact.phone === existing.phone) {
          return true;
        }

        // Check email match
        if (contact.email && existing.email && contact.email.toLowerCase() === existing.email.toLowerCase()) {
          return true;
        }
      }

      return false;
    } catch (error) {
      console.error('❌ Error checking duplicate contact:', error);
      return false; // On error, allow (safer)
    }
  }

  /**
   * Set a contact as the self contact
   * This will unset any existing self contact
   * @param contactId - The contact ID to set as self
   */
  static async setSelfContact(contactId: string): Promise<void> {
    try {
      // Unset any existing self contacts
      await this.ensureOnlyOneSelf();

      // Set this contact as self
      const contactRef = doc(db, 'contacts', contactId);
      
      // Sanitize: remove undefined values (Firestore rejects undefined)
      const sanitizedUpdate = sanitizeForFirestore({
        type: 'self',
        updatedAt: serverTimestamp(),
      });
      
      await updateDoc(contactRef, sanitizedUpdate);

      console.log('✅ Self contact set:', contactId);
    } catch (error) {
      console.error('❌ Error setting self contact:', error);
      throw error;
    }
  }

  /**
   * Ensure only one self contact exists
   * If multiple exist, keeps the first one and sets others to "person"
   */
  private static async ensureOnlyOneSelf(): Promise<void> {
    try {
      const q = query(
        collection(db, 'contacts'),
        where('type', '==', 'self')
      );
      const querySnapshot = await getDocs(q);

      if (querySnapshot.size <= 1) {
        return; // Already correct
      }

      // Keep the first one, set others to "person"
      const docs = querySnapshot.docs;
      for (let i = 1; i < docs.length; i++) {
        // Sanitize: remove undefined values (Firestore rejects undefined)
        const sanitizedUpdate = sanitizeForFirestore({
          type: 'person',
          updatedAt: serverTimestamp(),
        });
        
        await updateDoc(docs[i].ref, sanitizedUpdate);
        console.log(`⚠️ Changed duplicate self contact to person: ${docs[i].id}`);
      }
    } catch (error) {
      console.error('❌ Error ensuring only one self contact:', error);
      // Non-critical, don't throw
    }
  }

  /**
   * Update a contact
   * @param contactId - The contact ID
   * @param updates - Partial contact data to update
   */
  static async updateContact(
    contactId: string,
    updates: Partial<Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<void> {
    try {
      // If setting type to "self", ensure only one self exists
      if (updates.type === 'self') {
        await this.ensureOnlyOneSelf();
      }

      const contactRef = doc(db, 'contacts', contactId);
      
      // Sanitize: remove undefined values (Firestore rejects undefined)
      const sanitizedUpdates = sanitizeForFirestore({
        ...updates,
        updatedAt: serverTimestamp(),
      });
      
      await updateDoc(contactRef, sanitizedUpdates);

      console.log('✅ Contact updated:', contactId);
    } catch (error) {
      console.error('❌ Error updating contact:', error);
      throw error;
    }
  }

  /**
   * Delete a contact
   * @param contactId - The contact ID to delete
   */
  static async deleteContact(contactId: string): Promise<void> {
    try {
      const { deleteDoc: deleteDocFn } = await import('firebase/firestore');
      const contactRef = doc(db, 'contacts', contactId);
      await deleteDocFn(contactRef);
      console.log('✅ Contact deleted:', contactId);
    } catch (error) {
      console.error('❌ Error deleting contact:', error);
      throw error;
    }
  }
}

