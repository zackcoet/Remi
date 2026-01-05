/**
 * Entity Identity Graph Utility
 * Resolves entity identities by matching names and aliases to prevent duplicates
 */

import { collection, query, where, getDocs, updateDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { normalizeEntityName } from './entityNormalization';

export interface ResolvedEntity {
  entityId: string;
  entityName: string;
  wasExisting: boolean;
  aliasesAppended: string[];
}

/**
 * Resolve entity identity by checking for existing entities by name or alias
 * @param inputName - The input entity name (may be an alias)
 * @param categoryId - The category ID
 * @param knownAliases - Optional array of known aliases from AI extraction
 * @returns Resolved entity information
 */
export async function resolveEntityIdentity(
  inputName: string,
  categoryId: string,
  knownAliases: string[] = []
): Promise<ResolvedEntity> {
  console.log('🧠 Resolving entity identity:', inputName);
  
  // Normalize input name
  const normalizedInput = normalizeEntityName(inputName);
  if (!normalizedInput) {
    throw new Error(`Invalid entity name: ${inputName}`);
  }

  const memoriesRef = collection(db, 'categories', categoryId, 'memories');
  
  // Get all entity profiles in this category
  const allProfilesQuery = query(
    memoriesRef,
    where('isProfile', '==', true)
  );
  const allProfilesSnapshot = await getDocs(allProfilesQuery);
  
  // Check each profile for matches
  for (const profileDoc of allProfilesSnapshot.docs) {
    const profileData = profileDoc.data();
    const primaryName = profileData.entity;
    const aliases = profileData.aliases || [];
    
    // Normalize primary name
    const normalizedPrimary = normalizeEntityName(primaryName);
    
    // Check if input matches primary name
    if (normalizedPrimary === normalizedInput) {
      console.log(`👤 Entity reused (exact match): ${normalizedInput}`);
      return {
        entityId: profileDoc.id,
        entityName: primaryName, // Return original primary name
        wasExisting: true,
        aliasesAppended: [],
      };
    }
    
    // Check if input matches any alias
    for (const alias of aliases) {
      const normalizedAlias = normalizeEntityName(alias);
      if (normalizedAlias === normalizedInput) {
        console.log(`🔍 Alias match found: ${normalizedInput} → ${primaryName}`);
        console.log(`👤 Entity reused (alias match)`);
        return {
          entityId: profileDoc.id,
          entityName: primaryName, // Return primary name, not the alias
          wasExisting: true,
          aliasesAppended: [],
        };
      }
    }
    
    // Check if primary name matches any known alias (reverse lookup)
    if (knownAliases.length > 0) {
      for (const knownAlias of knownAliases) {
        const normalizedKnownAlias = normalizeEntityName(knownAlias);
        if (normalizedKnownAlias === normalizedPrimary) {
          console.log(`🔍 Reverse alias match found: ${normalizedInput} (alias of ${primaryName})`);
          console.log(`👤 Entity reused (reverse alias match)`);
          
          // Append input name as alias if different
          const aliasesToAppend: string[] = [];
          if (normalizedInput !== normalizedPrimary) {
            aliasesToAppend.push(normalizedInput);
          }
          
          if (aliasesToAppend.length > 0) {
            await appendAliasesToEntity(profileDoc.id, categoryId, aliasesToAppend);
          }
          
          return {
            entityId: profileDoc.id,
            entityName: primaryName,
            wasExisting: true,
            aliasesAppended: aliasesToAppend,
          };
        }
      }
    }
  }
  
  // No match found - this is a new entity
  console.log(`👤 Entity resolved (new): ${normalizedInput}`);
  return {
    entityId: '', // Will be created by saveEntityProfileMemory
    entityName: normalizedInput,
    wasExisting: false,
    aliasesAppended: [],
  };
}

/**
 * Append aliases to an existing entity profile
 * @param entityId - The entity profile document ID
 * @param categoryId - The category ID
 * @param newAliases - Array of new aliases to add (will be normalized)
 */
async function appendAliasesToEntity(
  entityId: string,
  categoryId: string,
  newAliases: string[]
): Promise<void> {
  try {
    const profileRef = doc(db, 'categories', categoryId, 'memories', entityId);
    const profileDoc = await getDoc(profileRef);
    
    if (!profileDoc.exists()) {
      console.warn(`⚠️ Entity profile not found for alias update: ${entityId}`);
      return;
    }
    
    const profileData = profileDoc.data();
    const existingAliases = profileData.aliases || [];
    
    // Normalize and deduplicate new aliases
    const normalizedNewAliases = newAliases
      .map(alias => normalizeEntityName(alias))
      .filter((alias): alias is string => alias !== null && alias !== profileData.entity);
    
    // Merge with existing aliases (deduplicate)
    const allAliases = [...new Set([...existingAliases, ...normalizedNewAliases])];
    
    if (allAliases.length > existingAliases.length) {
      await updateDoc(profileRef, {
        aliases: allAliases,
        updatedAt: serverTimestamp(),
      });
      
      const addedAliases = allAliases.filter(a => !existingAliases.includes(a));
      console.log(`➕ Alias appended to entity: [${addedAliases.join(', ')}]`);
    }
  } catch (error) {
    console.error('❌ Error appending aliases to entity:', error);
    // Non-critical, don't throw
  }
}

/**
 * Append aliases to an entity after it's been created
 * This is a public function for use after entity creation
 */
export async function appendAliasesToEntityProfile(
  categoryId: string,
  entityName: string,
  newAliases: string[]
): Promise<void> {
  const memoriesRef = collection(db, 'categories', categoryId, 'memories');
  
  // Find the entity profile
  const entityQuery = query(
    memoriesRef,
    where('entity', '==', entityName),
    where('isProfile', '==', true)
  );
  const entitySnapshot = await getDocs(entityQuery);
  
  if (entitySnapshot.empty) {
    console.warn(`⚠️ Entity profile not found for alias update: ${entityName}`);
    return;
  }
  
  const entityDoc = entitySnapshot.docs[0];
  await appendAliasesToEntity(entityDoc.id, categoryId, newAliases);
}

