/**
 * Email Parser Utility
 * Parses .eml files to extract email metadata and content
 */

export interface ParsedEmail {
  subject: string;
  from: string;
  date: string;
  body: string; // First 500 characters
  fullBody?: string; // Full body for reference
}

/**
 * Parse an .eml file content
 * @param emlContent - The raw content of the .eml file
 * @returns Parsed email data or null if parsing fails
 */
export function parseEmlFile(emlContent: string): ParsedEmail | null {
  try {
    // Extract subject
    const subjectMatch = emlContent.match(/^Subject:\s*(.+)$/im);
    const subject = subjectMatch ? subjectMatch[1].trim() : 'No Subject';

    // Extract from
    const fromMatch = emlContent.match(/^From:\s*(.+)$/im);
    const from = fromMatch ? fromMatch[1].trim() : 'Unknown Sender';

    // Extract date
    const dateMatch = emlContent.match(/^Date:\s*(.+)$/im);
    const date = dateMatch ? dateMatch[1].trim() : 'Unknown Date';

    // Extract body - look for the first blank line after headers
    // This is a simple approach - real email parsing is more complex
    const bodyStart = emlContent.indexOf('\n\n');
    let body = '';
    
    if (bodyStart !== -1) {
      body = emlContent.substring(bodyStart + 2);
      
      // Remove quoted text markers and clean up
      body = body
        .replace(/^>.*$/gm, '') // Remove quoted lines
        .replace(/^On .* wrote:.*$/gm, '') // Remove "On ... wrote:" lines
        .replace(/\n{3,}/g, '\n\n') // Normalize multiple newlines
        .trim();
    }

    // Limit body to first 500 characters for preview
    const bodyPreview = body.length > 500 ? body.substring(0, 500) + '...' : body;

    return {
      subject,
      from,
      date,
      body: bodyPreview,
      fullBody: body,
    };
  } catch (error) {
    console.error('❌ Error parsing .eml file:', error);
    return null;
  }
}

