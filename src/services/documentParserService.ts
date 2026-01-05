/**
 * Document Parser Service
 * Uses OpenAI to extract structured information from documents
 */

import { extractJsonFromAIResponse } from '../utils/jsonExtractor';

export interface ParsedDocumentEntity {
  category: string; // Must be one of: "Family", "Friends", "Work", "Kids", "Activities", "Ideas", "Finances"
  entity: string; // Entity name (e.g., "Mom", "OpsPro", "Marissa")
  section: string; // Section name (e.g., "Meetings", "Preferences", "Contracts", "Notes")
  content: string; // The actual content to store
}

export interface ParsedDocumentReminder {
  title: string; // Reminder title
  datetime: string; // ISO datetime string (e.g., "2026-01-08T15:00:00")
  relatedEntity: string | null; // Related entity name if applicable
}

export interface ParsedDocument {
  entities: ParsedDocumentEntity[];
  reminders: ParsedDocumentReminder[];
}

const FIXED_CATEGORIES = [
  'Family',
  'Friends',
  'Work',
  'Kids',
  'Activities',
  'Ideas',
  'Finances',
] as const;

/**
 * Parse document text using AI to extract entities and reminders
 * @param documentText - The extracted text from the document
 * @returns Parsed document with entities and reminders
 */
export async function parseDocumentText(documentText: string): Promise<ParsedDocument> {
  const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

  if (!OPENAI_API_KEY) {
    throw new Error('EXPO_PUBLIC_OPENAI_API_KEY is missing from environment variables');
  }

  if (!documentText || !documentText.trim()) {
    throw new Error('Document text is empty');
  }

  try {
    console.log('🤖 Sending document to AI for parsing...');
    console.log('📄 Document length:', documentText.length, 'characters');

    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        input: [
          {
            role: 'system',
            content: `You are Remi AI. Extract structured information from documents. Return ONLY valid JSON with no explanation.

CRITICAL RULES:
1. Categories MUST be one of: ${FIXED_CATEGORIES.join(', ')}. NEVER create new categories.
2. Only extract entities that are clearly mentioned in the document.
3. Only create reminders when there is an explicit date/time mentioned.
4. Be conservative - if unsure, omit the item rather than guessing.`,
          },
          {
            role: 'user',
            content: `Parse this document and extract structured information:

${documentText}

Return ONLY valid JSON in this exact format:
{
  "entities": [
    {
      "category": "Work",
      "entity": "OpsPro",
      "section": "Meetings",
      "content": "Quarterly review meeting scheduled"
    }
  ],
  "reminders": [
    {
      "title": "OpsPro meeting",
      "datetime": "2026-01-08T15:00:00",
      "relatedEntity": "OpsPro"
    }
  ]
}

RULES:
- "category" MUST be one of: ${FIXED_CATEGORIES.join(', ')}. Use null if unclear.
- "entity" is the person/company name (e.g., "Mom", "OpsPro", "Marissa")
- "section" is the type of information (e.g., "Meetings", "Preferences", "Contracts", "Notes", "Important Info")
- "content" is the actual information to store
- "reminders" should ONLY include items with explicit dates/times
- "datetime" must be in ISO format: "YYYY-MM-DDTHH:mm:ss"
- "relatedEntity" should match an entity name from the entities array if applicable, otherwise null

Return an empty array if no relevant information is found.`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const json = await response.json();
    console.log('🔍 Raw document parse response:', JSON.stringify(json, null, 2));

    // Extract the text content from the first output item (Responses API format)
    if (!json.output || !Array.isArray(json.output) || json.output.length === 0) {
      throw new Error('Invalid response structure: missing output array');
    }

    const firstOutput = json.output[0];
    if (!firstOutput.content || !Array.isArray(firstOutput.content)) {
      throw new Error('Invalid response structure: missing content array in output');
    }

    // Find the object where type === "output_text"
    const textContent = firstOutput.content.find((item: any) => item.type === 'output_text');
    if (!textContent || !textContent.text) {
      throw new Error('Invalid response structure: missing output_text in content');
    }

    const text = textContent.text.trim();
    console.log('📝 Extracted text from response:', text.substring(0, 200) + '...');

    // Parse the JSON string (sanitize Markdown fences if present)
    let parsedContent: ParsedDocument;
    try {
      const cleanedText = extractJsonFromAIResponse(text);
      parsedContent = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error('❌ Failed to parse JSON from response. Raw text:', text);
      throw new Error(`Failed to parse JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`);
    }

    // Validate structure
    if (!parsedContent.entities || !Array.isArray(parsedContent.entities)) {
      parsedContent.entities = [];
    }
    if (!parsedContent.reminders || !Array.isArray(parsedContent.reminders)) {
      parsedContent.reminders = [];
    }

    // Validate categories
    parsedContent.entities = parsedContent.entities.filter((entity) => {
      if (!FIXED_CATEGORIES.includes(entity.category as any)) {
        console.warn(`⚠️ Invalid category "${entity.category}", filtering out`);
        return false;
      }
      return true;
    });

    console.log('📊 Parsed document:', {
      entitiesCount: parsedContent.entities.length,
      remindersCount: parsedContent.reminders.length,
    });

    return parsedContent;
  } catch (error) {
    console.error('❌ Error parsing document:', error);
    throw error;
  }
}

