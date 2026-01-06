/**
 * Entity Detection Utilities
 * Detects person names and pronouns in user queries for conversational context
 */

import { ContactsService } from '../services/contactsService';
import { normalizeEntityName } from './entityNormalization';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';

export interface ActiveEntity {
  id: string;
  name: string;
  type: 'person' | 'self';
}

/**
 * Pronouns that can be resolved to an active entity
 */
const PRONOUNS = {
  she: ['she', 'her', 'hers'],
  he: ['he', 'him', 'his'],
  they: ['they', 'them', 'their', 'theirs'],
  all: ['she', 'her', 'hers', 'he', 'him', 'his', 'they', 'them', 'their', 'theirs'],
};

/**
 * Relationship terms that might refer to contacts
 */
const RELATIONSHIP_TERMS = [
  'girlfriend', 'boyfriend', 'partner', 'spouse', 'wife', 'husband',
  'mom', 'mother', 'dad', 'father', 'parent',
  'sister', 'brother', 'sibling',
  'friend', 'colleague', 'boss', 'manager',
];

/**
 * Check if query contains pronouns
 */
export function containsPronouns(query: string): boolean {
  const lowerQuery = query.toLowerCase();
  return PRONOUNS.all.some(pronoun => {
    // Use word boundaries to avoid matching "her" in "here"
    const regex = new RegExp(`\\b${pronoun}\\b`, 'i');
    return regex.test(lowerQuery);
  });
}

/**
 * Extract potential person names from query
 * Looks for capitalized words (likely names) and relationship terms
 */
export function extractPotentialNames(query: string): string[] {
  const names: string[] = [];
  
  // Extract capitalized words (likely names)
  const capitalizedWords = query.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/g);
  if (capitalizedWords) {
    names.push(...capitalizedWords);
  }
  
  // Extract relationship terms
  const lowerQuery = query.toLowerCase();
  RELATIONSHIP_TERMS.forEach(term => {
    if (lowerQuery.includes(term)) {
      names.push(term);
    }
  });
  
  return names;
}

/**
 * Detect and resolve entity from query
 * Returns the active entity if a person is explicitly mentioned
 */
export async function detectEntityFromQuery(query: string): Promise<ActiveEntity | null> {
  try {
    // Get all contacts
    const contacts = await ContactsService.getContacts();
    
    // Extract potential names from query
    const potentialNames = extractPotentialNames(query);
    
    if (potentialNames.length === 0) {
      return null;
    }
    
    // Try to match each potential name to a contact
    for (const potentialName of potentialNames) {
      const normalizedPotential = normalizeEntityName(potentialName);
      
      // Check direct name match
      for (const contact of contacts) {
        const normalizedContact = normalizeEntityName(contact.name);
        
        if (normalizedContact === normalizedPotential) {
          return {
            id: contact.id,
            name: contact.name,
            type: contact.type,
          };
        }
        
        // Check if potential name is part of contact name (e.g., "Madison" matches "Madison Hunt")
        if (normalizedContact.includes(normalizedPotential) || normalizedPotential.includes(normalizedContact)) {
          return {
            id: contact.id,
            name: contact.name,
            type: contact.type,
          };
        }
      }
      
      // Check relationship terms (e.g., "my girlfriend", "my mom")
      const lowerPotential = potentialName.toLowerCase();
      if (RELATIONSHIP_TERMS.includes(lowerPotential)) {
        // Try to resolve relationship terms by checking memories
        // Look for entities in appropriate categories that might match
        const categoriesSnapshot = await getDocs(collection(db, 'categories'));
        
        // Map relationship terms to likely categories
        const relationshipToCategory: Record<string, string[]> = {
          'girlfriend': ['Friends', 'Family'],
          'boyfriend': ['Friends', 'Family'],
          'partner': ['Friends', 'Family'],
          'spouse': ['Family'],
          'wife': ['Family'],
          'husband': ['Family'],
          'mom': ['Family'],
          'mother': ['Family'],
          'dad': ['Family'],
          'father': ['Family'],
          'parent': ['Family'],
          'sister': ['Family'],
          'brother': ['Family'],
          'sibling': ['Family'],
          'friend': ['Friends'],
          'colleague': ['Work'],
          'boss': ['Work'],
          'manager': ['Work'],
        };
        
        const likelyCategories = relationshipToCategory[lowerPotential] || ['Family', 'Friends'];
        
        // Search memories in likely categories for entities
        for (const categoryDoc of categoriesSnapshot.docs) {
          const categoryData = categoryDoc.data();
          const categoryName = categoryData.name || '';
          
          if (likelyCategories.includes(categoryName)) {
            const memoriesRef = collection(db, 'categories', categoryDoc.id, 'memories');
            const memoriesSnapshot = await getDocs(memoriesRef);
            
            // If we find exactly one entity in this category, it might be the relationship
            const entities = new Set<string>();
            for (const memoryDoc of memoriesSnapshot.docs) {
              const memoryData = memoryDoc.data();
              if (memoryData.entity && memoryData.isProfile === true) {
                entities.add(memoryData.entity);
              }
            }
            
            // If only one entity found, it's likely the relationship
            if (entities.size === 1) {
              const entityName = Array.from(entities)[0];
              const matchingContact = await ContactsService.findContactByName(entityName);
              if (matchingContact) {
                return {
                  id: matchingContact.id,
                  name: matchingContact.name,
                  type: matchingContact.type,
                };
              }
              // Return memory entity if no contact found
              return {
                id: `memory_${categoryDoc.id}`,
                name: entityName,
                type: 'person',
              };
            }
          }
        }
        
        // If ambiguous or not found, return null to ask for clarification
        return null;
      }
    }
    
    // Also check entity names from memories
    const categoriesSnapshot = await getDocs(collection(db, 'categories'));
    for (const categoryDoc of categoriesSnapshot.docs) {
      const memoriesRef = collection(db, 'categories', categoryDoc.id, 'memories');
      const memoriesSnapshot = await getDocs(memoriesRef);
      
      for (const memoryDoc of memoriesSnapshot.docs) {
        const memoryData = memoryDoc.data();
        if (memoryData.entity) {
          const normalizedMemoryEntity = normalizeEntityName(memoryData.entity);
          
          for (const potentialName of potentialNames) {
            const normalizedPotential = normalizeEntityName(potentialName);
            
            if (normalizedMemoryEntity === normalizedPotential || 
                normalizedMemoryEntity.includes(normalizedPotential) ||
                normalizedPotential.includes(normalizedMemoryEntity)) {
              // Try to find a matching contact
              const matchingContact = await ContactsService.findContactByName(memoryData.entity);
              if (matchingContact) {
                return {
                  id: matchingContact.id,
                  name: matchingContact.name,
                  type: matchingContact.type,
                };
              }
              
              // If no contact found, return entity from memory (without contact ID)
              // We'll use the entity name as the ID for memory-only entities
              return {
                id: `memory_${memoryDoc.id}`,
                name: memoryData.entity,
                type: 'person', // Default to person if not in contacts
              };
            }
          }
        }
      }
    }
    
    return null;
  } catch (error) {
    console.error('❌ Error detecting entity from query:', error);
    return null;
  }
}

/**
 * Resolve pronouns in query to active entity name
 * Example: "What does she like?" → "What does Madison Hunt like?"
 */
export function resolvePronouns(query: string, activeEntity: ActiveEntity | null): string {
  if (!activeEntity) {
    return query; // No active entity, return original query
  }
  
  let resolvedQuery = query;
  const lowerQuery = query.toLowerCase();
  
  // Determine pronoun gender based on entity (simplified - in production, you'd check entity metadata)
  // For now, we'll replace all pronouns with the entity name
  const entityName = activeEntity.name;
  
  // Replace pronouns with entity name
  PRONOUNS.all.forEach(pronoun => {
    const regex = new RegExp(`\\b${pronoun}\\b`, 'gi');
    resolvedQuery = resolvedQuery.replace(regex, entityName);
  });
  
  // Also handle possessive forms
  resolvedQuery = resolvedQuery.replace(/\bher\b/gi, `${entityName}'s`);
  resolvedQuery = resolvedQuery.replace(/\bhis\b/gi, `${entityName}'s`);
  resolvedQuery = resolvedQuery.replace(/\btheir\b/gi, `${entityName}'s`);
  
  return resolvedQuery;
}

/**
 * Check if multiple entities match the query (ambiguity)
 */
export async function checkAmbiguity(query: string): Promise<ActiveEntity[]> {
  try {
    const potentialNames = extractPotentialNames(query);
    const matches: ActiveEntity[] = [];
    
    if (potentialNames.length === 0) {
      return [];
    }
    
    const contacts = await ContactsService.getContacts();
    
    for (const potentialName of potentialNames) {
      const normalizedPotential = normalizeEntityName(potentialName);
      
      for (const contact of contacts) {
        const normalizedContact = normalizeEntityName(contact.name);
        
        if (normalizedContact === normalizedPotential || 
            normalizedContact.includes(normalizedPotential) ||
            normalizedPotential.includes(normalizedContact)) {
          matches.push({
            id: contact.id,
            name: contact.name,
            type: contact.type,
          });
        }
      }
    }
    
    return matches;
  } catch (error) {
    console.error('❌ Error checking ambiguity:', error);
    return [];
  }
}

