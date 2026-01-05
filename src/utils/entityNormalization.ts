/**
 * Entity Normalization Utility
 * Normalizes entity names for consistent storage and lookup
 */

// Fixed list of top-level buckets
export const FIXED_BUCKETS = [
  "Family",
  "Friends", 
  "Work",
  "Kids",
  "Activities",
  "Ideas",
  "Finances"
] as const;

export type FixedBucket = typeof FIXED_BUCKETS[number];

/**
 * Normalize entity name for consistent storage
 * - Lowercase
 * - Trim whitespace
 * - Remove possessives ('s, s')
 * - Capitalize first letter
 */
export function normalizeEntityName(entity: string | null): string | null {
  if (!entity) return null;
  
  let normalized = entity.trim().toLowerCase();
  
  // Remove possessives
  normalized = normalized.replace(/'s$/, '').replace(/s'$/, '');
  
  // Capitalize first letter
  if (normalized.length > 0) {
    normalized = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }
  
  return normalized || null;
}

/**
 * Normalize section name for consistent storage
 * - Lowercase
 * - Replace spaces with underscores
 * - Trim whitespace
 */
export function normalizeSectionName(section: string | null): string {
  if (!section) return 'notes'; // Default section
  
  return section
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '') || 'notes';
}

/**
 * Validate that a bucket name is in the fixed list
 */
export function isValidBucket(bucket: string | null): bucket is FixedBucket {
  if (!bucket) return false;
  return FIXED_BUCKETS.includes(bucket as FixedBucket);
}

