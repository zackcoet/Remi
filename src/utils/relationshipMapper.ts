/**
 * Relationship Mapper Utility
 * Maps entities (people, relationships) to appropriate memory categories
 */

// Family relationship keywords
const FAMILY_KEYWORDS = [
  'mom', 'mother', 'mum', 'mama', 'ma',
  'dad', 'father', 'papa', 'pa',
  'sister', 'brother', 'sibling',
  'wife', 'husband', 'spouse', 'partner',
  'son', 'daughter', 'child', 'kid', 'kids',
  'grandma', 'grandmother', 'grandpa', 'grandfather', 'grandparent',
  'aunt', 'uncle', 'cousin', 'niece', 'nephew',
  'family', 'families'
];

// Friends relationship keywords
const FRIENDS_KEYWORDS = [
  'friend', 'friends', 'buddy', 'buddies',
  'pal', 'mate', 'colleague', 'coworker'
];

// Kids relationship keywords
const KIDS_KEYWORDS = [
  'kid', 'kids', 'child', 'children', 'son', 'daughter',
  'baby', 'babies', 'toddler', 'teen', 'teenager'
];

/**
 * Detect if a category name or entity should map to Family
 */
export function isFamilyEntity(entity: string | null): boolean {
  if (!entity) return false;
  const lower = entity.toLowerCase();
  return FAMILY_KEYWORDS.some(keyword => lower.includes(keyword));
}

/**
 * Detect if a category name or entity should map to Friends
 */
export function isFriendsEntity(entity: string | null): boolean {
  if (!entity) return false;
  const lower = entity.toLowerCase();
  return FRIENDS_KEYWORDS.some(keyword => lower.includes(keyword));
}

/**
 * Detect if a category name or entity should map to Kids
 */
export function isKidsEntity(entity: string | null): boolean {
  if (!entity) return false;
  const lower = entity.toLowerCase();
  return KIDS_KEYWORDS.some(keyword => lower.includes(keyword));
}

/**
 * Map an entity to the appropriate top-level category
 * Returns the category name or null if no mapping found
 */
export function mapEntityToCategory(entity: string | null): string | null {
  if (!entity) return null;
  
  if (isFamilyEntity(entity)) {
    return 'Family';
  }
  
  if (isKidsEntity(entity)) {
    return 'Kids';
  }
  
  if (isFriendsEntity(entity)) {
    return 'Friends';
  }
  
  // Check if entity matches a fixed bucket name
  const fixedBuckets = ['Family', 'Friends', 'Work', 'Kids', 'Activities', 'Ideas', 'Finances'];
  const lowerEntity = entity.toLowerCase();
  for (const bucket of fixedBuckets) {
    if (lowerEntity === bucket.toLowerCase()) {
      return bucket;
    }
  }
  
  return null;
}

/**
 * Extract entity name from text (e.g., "my mom" -> "mom", "Sarah" -> "Sarah")
 */
export function extractEntityName(text: string, category: string | null): string | null {
  if (!text || !category) return null;
  
  const lowerText = text.toLowerCase();
  const lowerCategory = category.toLowerCase();
  
  // If category is already a person name (capitalized, not a keyword), use it
  if (category && category[0] === category[0].toUpperCase() && 
      !FAMILY_KEYWORDS.includes(lowerCategory) && 
      !FRIENDS_KEYWORDS.includes(lowerCategory) &&
      !KIDS_KEYWORDS.includes(lowerCategory)) {
    return category;
  }
  
  // Try to extract from common patterns
  const patterns = [
    /(?:my|the|our)\s+(\w+)/i,
    /(\w+)(?:'s|s')\s+/i,
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
    }
  }
  
  // Fallback: use category if it looks like a name
  if (category && category.length > 0 && category[0] === category[0].toUpperCase()) {
    return category;
  }
  
  return null;
}

