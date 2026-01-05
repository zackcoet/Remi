/**
 * PDF Upload Service
 * Handles PDF file uploads for server-side text extraction
 * (pdfjs-dist breaks in Expo + Hermes, so PDF parsing is done server-side)
 */

import * as FileSystem from 'expo-file-system/legacy';
import { analyzeDocumentText, applyDocumentInsights, CONFIDENCE_THRESHOLD } from './documentIntelligenceService';

export interface PdfFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

/**
 * Upload PDF for server-side parsing and analyze with AI
 * @param file - PDF file object
 */
export async function uploadPdfForServerParsing(file: PdfFile): Promise<void> {
  try {
    console.log('📤 Uploading PDF to server:', file.name);
    console.log('📤 PDF file size:', file.size || 'unknown', 'bytes');

    // Create FormData for file upload
    // In React Native, FormData accepts file objects with uri
    const formData = new FormData();
    
    // @ts-ignore - FormData in React Native accepts file objects
    formData.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as any);

    // Upload to local dev server
    // Note: Don't set Content-Type header - let fetch set it with boundary
    const response = await fetch('http://192.168.1.160:3333/parse-pdf', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Server PDF parsing failed:', response.status, errorText);
      throw new Error(`Server PDF parsing failed: ${response.status}`);
    }

    const json = await response.json();
    console.log('📄 PDF extracted text length:', json.text?.length || 0);
    console.log('📄 PDF pages:', json.pages || 0);

    if (!json.text || json.text.length < 50) {
      console.warn('⚠️ PDF text too short or empty, skipping AI analysis');
      return;
    }

    // Analyze extracted text with AI (same as TXT/DOCX)
    const analysis = await analyzeDocumentText(json.text);
    console.log('🧠 Document insights:', analysis.insights);
    console.log('🧠 Insights found:', analysis.insights.length);

    // Apply confidence filtering (CRITICAL: before saving)
    const safeInsights = analysis.insights.filter((i) => i.confidence >= CONFIDENCE_THRESHOLD);
    
    console.log(`✅ Accepted insights: ${safeInsights.length} (threshold: ${CONFIDENCE_THRESHOLD})`);
    console.log(`⚠️ Filtered out: ${analysis.insights.length - safeInsights.length} low-confidence insights`);

    // Apply insights safely
    if (safeInsights.length > 0) {
      await applyDocumentInsights(safeInsights);
      console.log('📄 Document processed');
    } else {
      console.log('ℹ️ No high-confidence insights to save');
    }
  } catch (error) {
    console.error('❌ Error uploading PDF for server parsing:', error);
    throw error;
  }
}

