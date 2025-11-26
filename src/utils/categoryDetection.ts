/**
 * Category Detection Utility
 * Hybrid AI + Rule-based category detection system
 */

export interface CategoryDetectionResult {
  categoryName: string;
  isPerson: boolean;
  subcategory?: string;
}

/**
 * Detect if text references a person
 * @param text - The input text to analyze
 * @returns Person name if detected, null otherwise
 */
function detectPerson(text: string): string | null {
  const lowerText = text.toLowerCase();
  
  // Common person references
  const personKeywords = [
    // Family
    'mom', 'mother', 'mum', 'mama', 'ma',
    'dad', 'father', 'papa', 'pa',
    'brother', 'bro', 'sibling',
    'sister', 'sis',
    'grandma', 'grandmother', 'nana', 'nanna',
    'grandpa', 'grandfather', 'grandad', 'granddad',
    'uncle', 'aunt', 'auntie',
    'cousin',
    // Relationships
    'girlfriend', 'gf', 'partner',
    'boyfriend', 'bf',
    'wife', 'husband', 'spouse',
    'fiancé', 'fiancée',
    // Professional
    'coach', 'professor', 'prof', 'teacher', 'boss', 'manager',
    // Common names (add more as needed)
    'sam', 'sarah', 'john', 'mike', 'emily', 'david', 'lisa', 'chris',
  ];

  // Check for possessive forms (mom's, dad's, etc.)
  for (const keyword of personKeywords) {
    const regex = new RegExp(`\\b${keyword}'?s?\\b`, 'i');
    if (regex.test(lowerText)) {
      // Capitalize first letter
      return keyword.charAt(0).toUpperCase() + keyword.slice(1);
    }
  }

  return null;
}

/**
 * Rule-based category detection for non-person categories
 * @param text - The input text to analyze
 * @returns Category name based on keywords
 */
function ruleBasedCategory(text: string): string {
  const lowerText = text.toLowerCase();

  // Travel keywords
  if (/\b(travel|trip|flight|hotel|airport|vacation|holiday|journey|drive|road|trip)\b/i.test(lowerText)) {
    return 'Travel';
  }

  // Finance keywords
  if (/\b(bill|payment|invoice|budget|expense|salary|paycheck|tax|bank|account|credit|debit|loan)\b/i.test(lowerText)) {
    return 'Finance';
  }

  // Health keywords
  if (/\b(doctor|appointment|medicine|medication|prescription|hospital|clinic|therapy|exercise|workout|gym|health|medical)\b/i.test(lowerText)) {
    return 'Health';
  }

  // Shopping keywords
  if (/\b(buy|purchase|order|shop|shopping|store|grocery|groceries|amazon|delivery|pickup)\b/i.test(lowerText)) {
    return 'Shopping';
  }

  // Work keywords
  if (/\b(meeting|work|office|project|deadline|presentation|conference|call|email|task)\b/i.test(lowerText)) {
    return 'Work';
  }

  // Default fallback
  return 'General';
}

/**
 * Capitalize first letter of a string
 */
function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Detect category from text using hybrid approach
 * @param text - The input text to analyze
 * @param aiCategory - The category returned by AI (optional)
 * @returns Category detection result
 */
export function detectCategory(text: string, aiCategory?: string): CategoryDetectionResult {
  // First, check for person references
  const personCategory = detectPerson(text);
  
  if (personCategory) {
    return {
      categoryName: capitalize(personCategory),
      isPerson: true,
      subcategory: aiCategory || 'general',
    };
  }

  // Fall back to AI category or rule-based
  const finalCategory = aiCategory || ruleBasedCategory(text);
  
  return {
    categoryName: capitalize(finalCategory),
    isPerson: false,
    subcategory: 'general',
  };
}

