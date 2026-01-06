/**
 * Self Identity Detection Utility
 * Detects when a name in a document matches the user's self contact
 */

import { ContactsService } from '../services/contactsService';
import { normalizeEntityName } from './entityNormalization';

/**
 * Detect if a name matches the self contact
 * @param name - The name to check
 * @returns True if the name matches the self contact
 */
export async function isSelfIdentity(name: string | null): Promise<boolean> {
  if (!name) {
    return false;
  }

  try {
    const selfContact = await ContactsService.getSelfContact();
    if (!selfContact) {
      return false;
    }

    const normalizedInput = normalizeEntityName(name);
    const normalizedSelf = normalizeEntityName(selfContact.name);

    return normalizedInput === normalizedSelf;
  } catch (error) {
    console.error('❌ Error checking self identity:', error);
    return false;
  }
}

/**
 * Prompt user to set self identity if not already set
 * This should be called when a document contains a name that might be the user
 * @param detectedName - The name detected in the document
 * @returns True if user confirmed, false otherwise
 */
export async function promptForSelfIdentity(detectedName: string): Promise<boolean> {
  // This will be implemented in the UI layer
  // For now, return false (no self identity set)
  console.log(`💡 Potential self identity detected: ${detectedName}`);
  return false;
}

