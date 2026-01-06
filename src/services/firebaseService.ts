import { collection, addDoc, updateDoc, deleteDoc, doc, getDoc, getDocs, query, orderBy, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { Category, Reminder } from '../types';
import type { ParsedReminder } from './reminderParser';
import { normalizeEntityName } from '../utils/entityNormalization';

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

  // Category-based nested structure functions
  /**
   * Get or create a category by name
   * @param categoryName - The name of the category
   * @returns The category document ID
   */
  static async getOrCreateCategory(categoryName: string): Promise<string> {
    try {
      console.log('📁 getOrCreateCategory: Checking for category:', categoryName);
      
      // Check if category exists (case-insensitive)
      const categoriesRef = collection(db, 'categories');
      const allCategoriesSnapshot = await getDocs(categoriesRef);
      
      const foundCategory = allCategoriesSnapshot.docs.find(doc => {
        const existingName = doc.data().name;
        return existingName && existingName.toLowerCase() === categoryName.toLowerCase();
      });

      if (foundCategory) {
        // Category exists, return its ID
        console.log('✅ Category already exists:', foundCategory.id, 'with name:', foundCategory.data().name);
        return foundCategory.id;
      }

      // Category doesn't exist, create it
      console.log('📁 Creating new category:', categoryName);
      const categoryData = {
        name: categoryName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(categoriesRef, categoryData);
      console.log('✅ Created new category:', docRef.id, 'with name:', categoryName);
      return docRef.id;
    } catch (error) {
      console.error('❌ Error getting or creating category:', error);
      throw new Error('Failed to get or create category');
    }
  }

  /**
   * Save a memory to a category's nested memories collection
   * @param categoryId - The category document ID
   * @param memoryData - The memory data object with title and content
   * @returns The memory document ID
   */
  static async saveMemoryToCategory(
    categoryId: string,
    memoryData: {
      title: string | null;
      content: string | null;
      entity?: string | null;
      subHeading?: string | null;
    }
  ): Promise<string> {
    try {
      console.log('💾 saveMemoryToCategory called:', { categoryId, memoryData });
      
      const memoryDoc: any = {
        title: memoryData.title || 'Untitled',
        content: memoryData.content || '',
        createdAt: serverTimestamp(),
      };
      
      // Add structured fields if provided
      if (memoryData.entity) {
        memoryDoc.entity = memoryData.entity;
      }
      if (memoryData.subHeading) {
        memoryDoc.subHeading = memoryData.subHeading;
      }

      const memoriesRef = collection(db, 'categories', categoryId, 'memories');
      console.log('💾 Writing to path: /categories/' + categoryId + '/memories');
      const docRef = await addDoc(memoriesRef, memoryDoc);
      console.log('✅ Memory document created with ID:', docRef.id);
      console.log('✅ Memory data saved:', memoryDoc);
      return docRef.id;
    } catch (error) {
      console.error('❌ Error saving memory to category:', error);
      throw new Error('Failed to save memory to category');
    }
  }
  
  /**
   * Save or update a structured memory with entity and sub-heading
   * If a memory with the same entity and sub-heading exists, append to it
   * Otherwise, create a new memory
   * @param categoryId - The category document ID
   * @param memoryData - The structured memory data
   * @returns The memory document ID
   */
  static async saveStructuredMemory(
    categoryId: string,
    memoryData: {
      entity: string | null;
      subHeading: string | null;
      title: string | null;
      content: string | null;
    }
  ): Promise<string> {
    try {
      console.log('💾 saveStructuredMemory called:', { categoryId, memoryData });
      
      // If we have both entity and sub-heading, try to find existing memory
      if (memoryData.entity && memoryData.subHeading) {
        const memoriesRef = collection(db, 'categories', categoryId, 'memories');
        const existingQuery = query(
          memoriesRef,
          where('entity', '==', memoryData.entity),
          where('subHeading', '==', memoryData.subHeading)
        );
        const existingSnapshot = await getDocs(existingQuery);
        
        if (!existingSnapshot.empty) {
          // Update existing memory by appending content
          const existingDoc = existingSnapshot.docs[0];
          const existingData = existingDoc.data();
          const updatedContent = existingData.content 
            ? `${existingData.content}\n\n${memoryData.content}`
            : memoryData.content;
          
          await updateDoc(existingDoc.ref, {
            content: updatedContent,
            updatedAt: serverTimestamp(),
          });
          
          console.log('✅ Updated existing structured memory:', existingDoc.id);
          return existingDoc.id;
        }
      }
      
      // Create new memory
      return await this.saveMemoryToCategory(categoryId, memoryData);
    } catch (error) {
      console.error('❌ Error saving structured memory:', error);
      throw new Error('Failed to save structured memory');
    }
  }

  /**
   * Save memory to entity profile with sections
   * Creates or updates a single entity profile document with section-based storage
   * @param categoryId - The category (bucket) document ID
   * @param memoryData - The structured memory data
   * @returns The entity profile document ID
   */
  static async saveEntityProfileMemory(
    categoryId: string,
    memoryData: {
      entity: string | null;
      subHeading: string | null;
      content: string | null;
    }
  ): Promise<string> {
    try {
      // TEMPORARY LOG: Input validation
      console.log('🔍 saveEntityProfileMemory INPUT:');
      console.log('   - entity:', memoryData.entity, '(type:', typeof memoryData.entity, ')');
      console.log('   - subHeading:', memoryData.subHeading, '(type:', typeof memoryData.subHeading, ')');
      console.log('   - content:', memoryData.content, '(type:', typeof memoryData.content, ', length:', memoryData.content?.length || 0, ')');
      console.log('   - content truthy?', !!memoryData.content);
      console.log('   - content trimmed?', memoryData.content?.trim() || '');
      
      // TEMPORARY LOG: Bucket chosen
      const categoryDocRef = doc(db, 'categories', categoryId);
      const categoryDocSnap = await getDoc(categoryDocRef);
      const bucketName = categoryDocSnap.data()?.name || 'Unknown';
      console.log('📦 BUCKET CHOSEN:', bucketName);
      
      // Normalize entity name (use normalizeEntityName for consistency)
      const normalizedEntity = normalizeEntityName(memoryData.entity);
      
      // TEMPORARY LOG: Entity resolved
      console.log('👤 ENTITY RESOLVED:', normalizedEntity || 'null');
      
      // Normalize section name
      let sectionName = 'notes'; // Default section
      if (memoryData.subHeading && memoryData.subHeading.trim()) {
        const normalized = memoryData.subHeading.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
        if (normalized && normalized.length > 0) {
          sectionName = normalized;
        }
      }
      
      // TEMPORARY LOG: Section resolved
      console.log('📑 SECTION RESOLVED:');
      console.log('   - Raw subHeading:', memoryData.subHeading);
      console.log('   - Normalized section:', sectionName);
      
      // Validate content - check for empty strings, null, undefined
      const hasContent = memoryData.content && 
                        typeof memoryData.content === 'string' && 
                        memoryData.content.trim().length > 0;
      
      console.log('🔍 CONTENT VALIDATION:');
      console.log('   - hasContent:', hasContent);
      console.log('   - normalizedEntity:', normalizedEntity);
      console.log('   - Will proceed?', normalizedEntity && hasContent);
      
      if (!normalizedEntity || !hasContent) {
        // Fallback: save as regular memory
        console.log('⚠️ FALLBACK: Saving as regular memory');
        console.log('   - Reason: normalizedEntity?', !!normalizedEntity, 'hasContent?', hasContent);
        return await this.saveMemoryToCategory(categoryId, {
          title: normalizedEntity || 'Untitled',
          content: memoryData.content || '',
          entity: normalizedEntity,
          subHeading: memoryData.subHeading,
        });
      }
      
      const memoriesRef = collection(db, 'categories', categoryId, 'memories');
      
      // Try to find existing entity profile
      const entityQuery = query(
        memoriesRef,
        where('entity', '==', normalizedEntity),
        where('isProfile', '==', true)
      );
      const existingProfileSnapshot = await getDocs(entityQuery);
      
      if (!existingProfileSnapshot.empty) {
        // UPDATE EXISTING PROFILE
        const existingProfile = existingProfileSnapshot.docs[0];
        const existingData = existingProfile.data();
        const sections = existingData.sections || {};
        
        // TEMPORARY LOG: Writing section entry
        console.log("🧩 Writing section entry:", sectionName, memoryData.content);
        
        // Initialize section as array if it doesn't exist
        if (!sections[sectionName]) {
          sections[sectionName] = [];
        }
        
        // Handle backward compatibility: if section is a string, convert to array
        if (typeof sections[sectionName] === 'string') {
          console.log('   - Converting string section to array format');
          sections[sectionName] = [{
            content: sections[sectionName],
            createdAt: Date.now()
          }];
        }
        
        // Ensure section is an array
        if (!Array.isArray(sections[sectionName])) {
          sections[sectionName] = [];
        }
        
        // Append new entry to the section array
        // Use Date.now() instead of serverTimestamp() - Firestore doesn't allow serverTimestamp() inside arrays
        const contentToSave = memoryData.content?.trim() || '';
        console.log('🔍 CONTENT TO SAVE:');
        console.log('   - Original:', memoryData.content);
        console.log('   - Trimmed:', contentToSave);
        console.log('   - Length:', contentToSave.length);
        
        if (!contentToSave) {
          throw new Error('Content is empty after trimming');
        }
        
        const newEntry = {
          content: contentToSave,
          createdAt: Date.now()
        };
        sections[sectionName].push(newEntry);
        
        console.log('   - Appending to existing section:', sectionName);
        console.log('   - Section now has', sections[sectionName].length, 'entries');
        console.log('   - Last entry content:', sections[sectionName][sections[sectionName].length - 1].content);
        
        await updateDoc(existingProfile.ref, {
          sections: sections,
          updatedAt: serverTimestamp(), // Top-level field - OK to use serverTimestamp()
        });
        
        console.log('✅ APPEND DECISION: Updated existing entity profile');
        console.log('✅ Profile saved successfully, skipping fallback');
        console.log('   - Entity:', normalizedEntity);
        console.log('   - Section:', sectionName);
        console.log('   - Profile ID:', existingProfile.id);
        console.log('   - All sections in profile:', Object.keys(sections).join(', '));
        
        return existingProfile.id;
      } else {
        // CREATE NEW PROFILE
        // TEMPORARY LOG: Writing section entry
        console.log("🧩 Writing section entry:", sectionName, memoryData.content);
        
        // Initialize section as array with first entry
        // Use Date.now() instead of serverTimestamp() - Firestore doesn't allow serverTimestamp() inside arrays
        const contentToSave = memoryData.content?.trim() || '';
        console.log('🔍 CONTENT TO SAVE (NEW PROFILE):');
        console.log('   - Original:', memoryData.content);
        console.log('   - Trimmed:', contentToSave);
        console.log('   - Length:', contentToSave.length);
        
        if (!contentToSave) {
          throw new Error('Content is empty after trimming');
        }
        
        const sections: Record<string, Array<{content: string, createdAt: number}>> = {
          [sectionName]: [{
            content: contentToSave,
            createdAt: Date.now()
          }]
        };
        
        console.log('   - Creating new section:', sectionName);
        console.log('   - Section initialized with 1 entry');
        console.log('   - Entry content:', sections[sectionName][0].content);
        
        const profileDoc = {
          entity: normalizedEntity,
          title: normalizedEntity,
          isProfile: true,
          sections: sections,
          aliases: [], // Initialize aliases array
          createdAt: serverTimestamp(), // Top-level field - OK to use serverTimestamp()
          updatedAt: serverTimestamp(), // Top-level field - OK to use serverTimestamp()
        };
        
        const docRef = await addDoc(memoriesRef, profileDoc);
        
        console.log('✅ CREATE DECISION: Created new entity profile');
        console.log('✅ Profile saved successfully, skipping fallback');
        console.log('   - Entity:', normalizedEntity);
        console.log('   - Section:', sectionName);
        console.log('   - Profile ID:', docRef.id);
        
        return docRef.id;
      }
    } catch (error) {
      console.error('❌ Error saving entity profile memory:', error);
      // FALLBACK: Try to save as regular memory
      try {
        console.log('🔄 FALLBACK: Attempting regular memory save');
        return await this.saveMemoryToCategory(categoryId, {
          title: memoryData.entity || 'Untitled',
          content: memoryData.content || '',
          entity: memoryData.entity,
          subHeading: memoryData.subHeading,
        });
      } catch (fallbackError) {
        console.error('❌ CRITICAL: All save attempts failed:', fallbackError);
        throw new Error('Failed to save memory - all fallbacks exhausted');
      }
    }
  }

  /**
   * Update a specific entry in an entity profile section
   * If newContent is empty, deletes the entry
   * @param categoryId - The category document ID
   * @param profileId - The profile document ID
   * @param sectionName - The section name
   * @param entryIndex - The index of the entry in the section array
   * @param newContent - The new content for the entry (empty string to delete)
   * @returns Promise<void>
   */
  static async updateProfileEntry(
    categoryId: string,
    profileId: string,
    sectionName: string,
    entryIndex: number,
    newContent: string
  ): Promise<void> {
    try {
      console.log('✏️ updateProfileEntry called:', { categoryId, profileId, sectionName, entryIndex });
      
      const profileRef = doc(db, 'categories', categoryId, 'memories', profileId);
      const profileDoc = await getDoc(profileRef);
      
      if (!profileDoc.exists()) {
        throw new Error('Profile not found');
      }
      
      const profileData = profileDoc.data();
      const sections = { ...(profileData.sections || {}) };
      
      // Ensure section exists and is an array
      if (!sections[sectionName] || !Array.isArray(sections[sectionName])) {
        throw new Error(`Section ${sectionName} not found or is not an array`);
      }
      
      // Validate entry index
      if (entryIndex < 0 || entryIndex >= sections[sectionName].length) {
        throw new Error(`Invalid entry index: ${entryIndex}`);
      }
      
      const trimmedContent = newContent.trim();
      
      // If content is empty, delete the entry
      if (!trimmedContent) {
        console.log('🗑️ Deleting entry (empty content)');
        sections[sectionName].splice(entryIndex, 1);
        
        // If section is now empty, delete the section
        if (sections[sectionName].length === 0) {
          console.log('🗑️ Deleting empty section:', sectionName);
          delete sections[sectionName];
        }
      } else {
        // Update the entry content
        sections[sectionName][entryIndex] = {
          ...sections[sectionName][entryIndex],
          content: trimmedContent,
        };
      }
      
      // Update the document
      await updateDoc(profileRef, {
        sections: sections,
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Profile entry updated/deleted successfully');
    } catch (error) {
      console.error('❌ Error updating profile entry:', error);
      throw error;
    }
  }

  /**
   * Toggle pin status of a specific entry in an entity profile section
   * @param categoryId - The category document ID
   * @param profileId - The profile document ID
   * @param sectionName - The section name
   * @param entryIndex - The index of the entry in the section array
   * @param pinned - The new pinned status
   * @returns Promise<void>
   */
  static async toggleEntryPin(
    categoryId: string,
    profileId: string,
    sectionName: string,
    entryIndex: number,
    pinned: boolean
  ): Promise<void> {
    try {
      console.log('📌 toggleEntryPin called:', { categoryId, profileId, sectionName, entryIndex, pinned });
      
      const profileRef = doc(db, 'categories', categoryId, 'memories', profileId);
      const profileDoc = await getDoc(profileRef);
      
      if (!profileDoc.exists()) {
        throw new Error('Profile not found');
      }
      
      const profileData = profileDoc.data();
      const sections = { ...(profileData.sections || {}) };
      
      // Ensure section exists and is an array
      if (!sections[sectionName] || !Array.isArray(sections[sectionName])) {
        throw new Error(`Section ${sectionName} not found or is not an array`);
      }
      
      // Validate entry index
      if (entryIndex < 0 || entryIndex >= sections[sectionName].length) {
        throw new Error(`Invalid entry index: ${entryIndex}`);
      }
      
      // Update the entry's pinned status
      sections[sectionName][entryIndex] = {
        ...sections[sectionName][entryIndex],
        pinned: pinned,
      };
      
      // Update the document
      await updateDoc(profileRef, {
        sections: sections,
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Entry pin status updated successfully');
    } catch (error) {
      console.error('❌ Error toggling entry pin:', error);
      throw error;
    }
  }

  /**
   * Delete a specific entry from an entity profile section
   * @param categoryId - The category document ID
   * @param profileId - The profile document ID
   * @param sectionName - The section name
   * @param entryIndex - The index of the entry to delete
   * @returns Promise<void>
   */
  static async deleteProfileEntry(
    categoryId: string,
    profileId: string,
    sectionName: string,
    entryIndex: number
  ): Promise<void> {
    try {
      console.log('🗑️ deleteProfileEntry called:', { categoryId, profileId, sectionName, entryIndex });
      
      const profileRef = doc(db, 'categories', categoryId, 'memories', profileId);
      const profileDoc = await getDoc(profileRef);
      
      if (!profileDoc.exists()) {
        throw new Error('Profile not found');
      }
      
      const profileData = profileDoc.data();
      const sections = { ...(profileData.sections || {}) };
      
      // Ensure section exists and is an array
      if (!sections[sectionName] || !Array.isArray(sections[sectionName])) {
        throw new Error(`Section ${sectionName} not found or is not an array`);
      }
      
      // Validate entry index
      if (entryIndex < 0 || entryIndex >= sections[sectionName].length) {
        throw new Error(`Invalid entry index: ${entryIndex}`);
      }
      
      // Delete the entry
      sections[sectionName].splice(entryIndex, 1);
      
      // If section is now empty, delete the section
      if (sections[sectionName].length === 0) {
        console.log('🗑️ Deleting empty section:', sectionName);
        delete sections[sectionName];
      }
      
      // Update the document
      await updateDoc(profileRef, {
        sections: sections,
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Profile entry deleted successfully');
    } catch (error) {
      console.error('❌ Error deleting profile entry:', error);
      throw error;
    }
  }

  /**
   * Delete an entire section from an entity profile
   * @param categoryId - The category document ID
   * @param profileId - The profile document ID
   * @param sectionName - The section name to delete
   * @returns Promise<void>
   */
  /**
   * Update entity aliases in an existing profile
   * @param categoryId - The category document ID
   * @param entityName - The normalized entity name
   * @param newAliases - Array of new aliases to add (will be normalized and deduplicated)
   */
  static async updateEntityAliases(
    categoryId: string,
    entityName: string,
    newAliases: string[]
  ): Promise<void> {
    try {
      const memoriesRef = collection(db, 'categories', categoryId, 'memories');
      
      // Find existing entity profile
      const entityQuery = query(
        memoriesRef,
        where('entity', '==', entityName),
        where('isProfile', '==', true)
      );
      const existingProfileSnapshot = await getDocs(entityQuery);
      
      if (existingProfileSnapshot.empty) {
        console.warn(`⚠️ Entity profile not found for alias update: ${entityName}`);
        return;
      }
      
      const existingProfile = existingProfileSnapshot.docs[0];
      const existingData = existingProfile.data();
      const existingAliases = existingData.aliases || [];
      
      // Normalize and deduplicate new aliases
      const normalizedNewAliases = newAliases
        .map(alias => normalizeEntityName(alias))
        .filter((alias): alias is string => alias !== null && alias !== entityName);
      
      // Merge with existing aliases (deduplicate)
      const allAliases = [...new Set([...existingAliases, ...normalizedNewAliases])];
      
      if (allAliases.length > existingAliases.length) {
        await updateDoc(existingProfile.ref, {
          aliases: allAliases,
          updatedAt: serverTimestamp(),
        });
        console.log(`✅ Entity aliases updated: ${entityName} → [${allAliases.join(', ')}]`);
      }
    } catch (error) {
      console.error('❌ Error updating entity aliases:', error);
      // Non-critical, don't throw
    }
  }

  static async deleteProfileSection(
    categoryId: string,
    profileId: string,
    sectionName: string
  ): Promise<void> {
    try {
      console.log('🗑️ deleteProfileSection called:', { categoryId, profileId, sectionName });
      
      const profileRef = doc(db, 'categories', categoryId, 'memories', profileId);
      const profileDoc = await getDoc(profileRef);
      
      if (!profileDoc.exists()) {
        throw new Error('Profile not found');
      }
      
      const profileData = profileDoc.data();
      const sections = { ...(profileData.sections || {}) };
      
      // Delete the section
      delete sections[sectionName];
      
      // Update the document
      await updateDoc(profileRef, {
        sections: sections,
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Profile section deleted successfully');
    } catch (error) {
      console.error('❌ Error deleting profile section:', error);
      throw error;
    }
  }

  /**
   * Manually add a new section to an entity profile
   * @param categoryId - The category document ID
   * @param profileId - The profile document ID
   * @param sectionName - The normalized section name
   * @param initialContent - Optional initial content for the section
   * @returns Promise<void>
   */
  static async addProfileSection(
    categoryId: string,
    profileId: string,
    sectionName: string,
    initialContent?: string
  ): Promise<void> {
    try {
      console.log('➕ addProfileSection called:', { categoryId, profileId, sectionName, hasContent: !!initialContent });
      
      const profileRef = doc(db, 'categories', categoryId, 'memories', profileId);
      const profileDoc = await getDoc(profileRef);
      
      if (!profileDoc.exists()) {
        throw new Error('Profile not found');
      }
      
      const profileData = profileDoc.data();
      const sections = { ...(profileData.sections || {}) };
      
      // Check if section already exists
      if (sections[sectionName]) {
        throw new Error(`Section "${sectionName}" already exists`);
      }
      
      // Create new section with optional initial entry
      const newSection: Array<{content: string, createdAt: number}> = [];
      if (initialContent && initialContent.trim()) {
        newSection.push({
          content: initialContent.trim(),
          createdAt: Date.now(),
        });
      }
      
      sections[sectionName] = newSection;
      
      // Update the document
      await updateDoc(profileRef, {
        sections: sections,
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Profile section added successfully');
    } catch (error) {
      console.error('❌ Error adding profile section:', error);
      throw error;
    }
  }

  /**
   * Rename a section in an entity profile
   * @param categoryId - The category document ID
   * @param profileId - The profile document ID
   * @param oldSectionName - The current normalized section name
   * @param newSectionName - The new normalized section name
   * @returns Promise<void>
   */
  static async renameProfileSection(
    categoryId: string,
    profileId: string,
    oldSectionName: string,
    newSectionName: string
  ): Promise<void> {
    try {
      console.log('✏️ renameProfileSection called:', { categoryId, profileId, oldSectionName, newSectionName });
      
      const profileRef = doc(db, 'categories', categoryId, 'memories', profileId);
      const profileDoc = await getDoc(profileRef);
      
      if (!profileDoc.exists()) {
        throw new Error('Profile not found');
      }
      
      const profileData = profileDoc.data();
      const sections = { ...(profileData.sections || {}) };
      
      // Check if old section exists
      if (!sections[oldSectionName]) {
        throw new Error(`Section "${oldSectionName}" not found`);
      }
      
      // Check if new section name already exists
      if (sections[newSectionName] && newSectionName !== oldSectionName) {
        throw new Error(`Section "${newSectionName}" already exists`);
      }
      
      // Get the entries from the old section
      const sectionEntries = sections[oldSectionName];
      
      // Remove the old section
      delete sections[oldSectionName];
      
      // Add the new section with the same entries
      sections[newSectionName] = sectionEntries;
      
      // Update the document
      await updateDoc(profileRef, {
        sections: sections,
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Profile section renamed successfully');
    } catch (error) {
      console.error('❌ Error renaming profile section:', error);
      throw error;
    }
  }

  /**
   * Save a reminder to a category's nested reminders collection
   * @param categoryId - The category document ID
   * @param reminderData - The reminder data from parsed result
   * @returns The reminder document ID
   */
  static async saveReminderToCategory(
    categoryId: string,
    reminderData: {
      reminder: string;
      datetime: Timestamp | string;
      tags: string[];
    }
  ): Promise<string> {
    try {
      console.log('📌 saveReminderToCategory called:', { categoryId, reminder: reminderData.reminder });
      const remindersRef = collection(db, 'categories', categoryId, 'reminders');

      // Ensure datetime is a Firestore Timestamp
      let datetimeValue: Timestamp | null = null;
      if (reminderData.datetime) {
        if (reminderData.datetime instanceof Timestamp) {
          datetimeValue = reminderData.datetime;
        } else if (typeof reminderData.datetime === 'string') {
          // Legacy: convert string to Timestamp (should not happen with new code)
          console.warn('⚠️ Received datetime as string, converting to Timestamp');
          const date = new Date(reminderData.datetime);
          datetimeValue = Timestamp.fromDate(date);
        }
      }

      const reminderDoc = {
        reminder: reminderData.reminder,
        datetime: datetimeValue,
        tags: reminderData.tags ?? [],
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      console.log('📌 Writing to path: /categories/' + categoryId + '/reminders');
      const docRef = await addDoc(remindersRef, reminderDoc);
      console.log('✅ Reminder document created with ID:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Error saving reminder to category:', error);
      throw new Error('Failed to save reminder to category');
    }
  }
}
