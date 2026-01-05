/**
 * Document Parser Utility
 * Extracts text from various document formats
 */

import * as FileSystem from 'expo-file-system/legacy';

export interface DocumentText {
  text: string;
  fileName: string;
  fileType: string;
}

/**
 * Extract text from a document file
 * @param fileUri - The URI of the file
 * @param fileName - The name of the file
 * @returns Extracted text content
 */
export async function extractDocumentText(
  fileUri: string,
  fileName: string
): Promise<DocumentText> {
  try {
    const fileExtension = fileName.toLowerCase().split('.').pop() || '';
    
    // HARDEN: Only support .txt files for now
    const supportedExtensions = ['txt'];
    const unsupportedExtensions = ['docx', 'pdf', 'md', 'rtf', 'doc'];
    
    if (!supportedExtensions.includes(fileExtension)) {
      if (unsupportedExtensions.includes(fileExtension)) {
        throw new Error(
          `${fileExtension.toUpperCase()} files are not yet supported for document intelligence. ` +
          `Please use .txt files. Support for ${fileExtension.toUpperCase()} is coming soon.`
        );
      } else {
        throw new Error(
          `Unsupported file type: .${fileExtension}. Only .txt files are supported for document intelligence.`
        );
      }
    }
    
    if (fileExtension === 'txt') {
      // Plain text file - the only supported type
      console.log('📄 Reading plain text file:', fileName);
      const text = await FileSystem.readAsStringAsync(fileUri);
      
      if (!text || text.trim().length === 0) {
        throw new Error('Document appears to be empty.');
      }
      
      return {
        text: text.trim(),
        fileName,
        fileType: 'text/plain',
      };
    } else {
      // This should never be reached due to validation above, but kept as safety
      throw new Error(`Unsupported file type: .${fileExtension}`);
    }
  } catch (error) {
    console.error('❌ Error extracting document text:', error);
    // Re-throw with context
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to extract text from document');
  }
}

