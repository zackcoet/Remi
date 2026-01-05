/**
 * Document Intelligence Service
 * Analyzes document text to extract structured insights (memories and reminders)
 */

export type DocumentInsight = {
  type: 'memory' | 'reminder';
  confidence: number; // 0–1
  category?: string; // Must be from fixed list
  entity?: string; // Person/entity name
  subHeading?: string; // Section name (Preferences, Meetings, etc.)
  content?: string; // Memory content
  reminderText?: string; // Reminder title
  datetime?: string | null; // ISO datetime string
};

export type DocumentAnalysisResult = {
  insights: DocumentInsight[];
};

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
 * Analyze document text and extract structured insights
 * @param documentText - The extracted text from the document
 * @returns Analysis result with insights array
 */
export async function analyzeDocument(documentText: string): Promise<DocumentAnalysisResult> {
  const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

  if (!OPENAI_API_KEY) {
    throw new Error('EXPO_PUBLIC_OPENAI_API_KEY is missing from environment variables');
  }

  if (!documentText || !documentText.trim()) {
    throw new Error('Document text is empty');
  }

  try {
    console.log('🧠 Analyzing document with AI...');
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
            content: `You are Remi AI, a document intelligence system. Analyze documents and extract structured insights.

CRITICAL RULES:
1. Categories MUST be one of: ${FIXED_CATEGORIES.join(', ')}. NEVER create new categories.
2. Only extract insights with HIGH confidence (≥0.7). Be conservative.
3. Only create reminders when there is an EXPLICIT date/time mentioned.
4. Prefer memories over reminders when information is general.
5. If unsure about anything, omit it rather than guessing.`,
          },
          {
            role: 'user',
            content: `Analyze this document and extract structured insights:

${documentText}

Return ONLY valid JSON in this exact format:
{
  "insights": [
    {
      "type": "memory",
      "confidence": 0.9,
      "category": "Work",
      "entity": "OpsPro",
      "subHeading": "Meetings",
      "content": "Quarterly review meeting scheduled for Q1"
    },
    {
      "type": "reminder",
      "confidence": 0.95,
      "category": "Work",
      "entity": "OpsPro",
      "reminderText": "OpsPro quarterly review",
      "datetime": "2026-01-08T15:00:00"
    }
  ]
}

RULES FOR INSIGHTS:
- "type": Either "memory" or "reminder"
- "confidence": Number between 0 and 1. Only include insights with confidence ≥ 0.7
- "category": MUST be one of: ${FIXED_CATEGORIES.join(', ')}. Use null if unclear.
- "entity": Person/company name (e.g., "Mom", "OpsPro", "Marissa"). Use null if not about a specific entity.
- "subHeading": Type of information:
  * "Preferences" (likes, dislikes, favorites)
  * "Meetings" (scheduled meetings, appointments)
  * "Important Info" (medical, critical facts)
  * "Contracts" (agreements, terms)
  * "Notes" (general notes, observations)
  * Other relevant sections
- "content": The actual information to store (for memories)
- "reminderText": Title for the reminder (for reminders)
- "datetime": ISO format "YYYY-MM-DDTHH:mm:ss" (for reminders only, null if no date/time)

MEMORY vs REMINDER:
- MEMORY: Facts, preferences, information to remember (no specific action/time)
- REMINDER: Action items with explicit dates/times

EXAMPLES:
- "Mom likes white wine" → memory (Preferences)
- "Meeting with OpsPro on Jan 8 at 3pm" → reminder (with datetime) + memory (Meetings)
- "Sarah's birthday is March 15" → memory (Birthday)
- "Quarterly review scheduled" → memory (Meetings) - no reminder unless date/time specified

Return an empty insights array if no high-confidence insights are found.`,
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
    console.log('🔍 Raw document analysis response:', JSON.stringify(json, null, 2));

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

    // Parse the JSON string
    let parsedResult: DocumentAnalysisResult;
    try {
      parsedResult = JSON.parse(text);
    } catch (parseError) {
      console.error('❌ Failed to parse JSON from response. Raw text:', text);
      throw new Error(
        `Failed to parse JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`
      );
    }

    // Validate structure
    if (!parsedResult.insights || !Array.isArray(parsedResult.insights)) {
      console.warn('⚠️ Invalid insights structure, defaulting to empty array');
      parsedResult.insights = [];
    }

    // Filter and validate insights
    const validatedInsights = parsedResult.insights.filter((insight) => {
      // Filter by confidence threshold
      if (!insight.confidence || insight.confidence < 0.7) {
        console.warn(`⚠️ Insight filtered out due to low confidence: ${insight.confidence}`);
        return false;
      }

      // Validate category if provided
      if (insight.category && !FIXED_CATEGORIES.includes(insight.category as any)) {
        console.warn(`⚠️ Invalid category "${insight.category}", filtering out`);
        return false;
      }

      // Validate type
      if (insight.type !== 'memory' && insight.type !== 'reminder') {
        console.warn(`⚠️ Invalid insight type "${insight.type}", filtering out`);
        return false;
      }

      // Validate memory has required fields
      if (insight.type === 'memory') {
        if (!insight.content || !insight.content.trim()) {
          console.warn('⚠️ Memory insight missing content, filtering out');
          return false;
        }
      }

      // Validate reminder has required fields
      if (insight.type === 'reminder') {
        if (!insight.reminderText || !insight.reminderText.trim()) {
          console.warn('⚠️ Reminder insight missing reminderText, filtering out');
          return false;
        }
        if (!insight.datetime) {
          console.warn('⚠️ Reminder insight missing datetime, filtering out');
          return false;
        }
      }

      return true;
    });

    console.log('✅ Document analysis complete:', {
      totalInsights: parsedResult.insights.length,
      validatedInsights: validatedInsights.length,
      memories: validatedInsights.filter((i) => i.type === 'memory').length,
      reminders: validatedInsights.filter((i) => i.type === 'reminder').length,
    });

    return {
      insights: validatedInsights,
    };
  } catch (error) {
    console.error('❌ Error analyzing document:', error);
    throw error;
  }
}

