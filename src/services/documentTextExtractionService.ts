/**
 * Document Text Extraction Service
 * Extracts plain text from various document formats (TXT, DOCX)
 * PDF parsing is handled server-side
 */

import * as FileSystem from 'expo-file-system/legacy';
import mammoth from 'mammoth';

/**
 * Extract text from a document file
 * @param file - File object with uri, type, and name
 * @returns Extracted plain text
 */
export async function extractTextFromDocument(file: {
  uri: string;
  type: string;
  name: string;
}): Promise<string> {
  console.log('📄 Document type:', file.type);
  console.log('📄 Extracting text from document:', file.name);

  if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
    const text = await FileSystem.readAsStringAsync(file.uri);
    console.log('📄 TXT extracted text length:', text.length);
    return text;
  }

  if (
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    file.name.toLowerCase().endsWith('.docx')
  ) {
    const text = await extractDocxText(file.uri);
    console.log('📄 DOCX extracted text length:', text.length);
    return text;
  }

  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    // PDF parsing requires server-side processing (pdfjs-dist breaks in Expo + Hermes)
    return '__PDF_REQUIRES_SERVER__';
  }

  throw new Error(`Unsupported document type: ${file.type || 'unknown'}`);
}

/**
 * Extract text from a DOCX file
 * @param uri - File URI
 * @returns Extracted text
 */
async function extractDocxText(uri: string): Promise<string> {
  try {
    console.log('📄 Extracting text from DOCX...');
    
    // Read file as base64
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Convert base64 to Uint8Array
    const buffer = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

    // Extract text using mammoth
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });

    const extractedText = result.value.trim();
    console.log(`✅ DOCX text extracted: ${extractedText.length} characters`);
    
    return extractedText;
  } catch (error) {
    console.error('❌ Error extracting DOCX text:', error);
    throw new Error(`Failed to extract text from DOCX: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

