/**
 * Date utility functions for parsing and formatting local dates
 */

/**
 * Parse a local datetime string into a Date object
 * @param dtString - Format: "YYYY-MM-DD HH:mm" (e.g., "2025-11-27 11:00")
 * @returns Date object in local timezone
 */
export function parseLocalDateTime(dtString: string): Date {
  // dtString example: "2025-11-27 11:00"
  const [datePart, timePart] = dtString.split(" ");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute);
}

/**
 * Format a Date object for display
 * @param date - Date object
 * @returns Formatted string (e.g., "Nov 27, 11:00 AM")
 */
export function formatLocalDateTime(date: Date): string {
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

