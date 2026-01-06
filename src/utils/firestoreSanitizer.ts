/**
 * Firestore Sanitizer Utility
 * Removes undefined values from objects before saving to Firestore
 * (Firestore rejects documents containing undefined values)
 */

/**
 * Sanitize an object for Firestore by removing undefined values
 * Preserves null values (they are valid in Firestore)
 * @param obj - The object to sanitize
 * @returns A new object with undefined values removed
 */
export function sanitizeForFirestore<T extends Record<string, any>>(obj: T): Partial<T> {
  const sanitized: Partial<T> = {};

  for (const [key, value] of Object.entries(obj)) {
    // Only exclude undefined values, preserve null and other falsy values
    if (value !== undefined) {
      sanitized[key as keyof T] = value;
    }
  }

  return sanitized;
}

