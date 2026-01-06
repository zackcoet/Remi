/**
 * Document Intelligence Service
 * Analyzes document text to extract structured insights (memories and reminders)
 */

import { analyzeWithAI } from '../services/openAiService';
import { FirebaseService } from './firebaseService';
import { normalizeEntityName, normalizeSectionName } from '../utils/entityNormalization';
import { Timestamp } from 'firebase/firestore';
import { resolveEntityIdentity, appendAliasesToEntityProfile } from '../utils/entityIdentityGraph';
import { extractJsonFromAIResponse } from '../utils/jsonExtractor';
import { ContactsService } from './contactsService';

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

export type StructuredEntity = {
  category: string;
  entity: string;
  aliases?: string[];
  sections: {
    preferences?: string[];
    facts?: string[];
    events?: string[];
    notes?: string[];
    [key: string]: string[] | undefined;
  };
};

export type StructuredReminder = {
  title: string;
  datetime: string;
  category?: string;
  relatedEntity?: string;
};

export type StructuredDocumentAnalysis = {
  entities: StructuredEntity[];
  reminders: StructuredReminder[];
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

// Confidence threshold for accepting insights (CRITICAL: do not lower)
export const CONFIDENCE_THRESHOLD = 0.75;

/**
 * Analyze document text and extract structured insights
 * @param text - The extracted text from the document
 * @returns Analysis result with insights array
 */
export async function analyzeDocumentText(text: string): Promise<DocumentAnalysisResult> {
  if (!text || !text.trim()) {
    throw new Error('Document text is empty');
  }

  try {
    console.log('🧠 Analyzing document with AI...');
    console.log('📄 Document length:', text.length, 'characters');

    const prompt = `
You are Remi, an AI memory extraction engine.
Your job is to extract structured personal knowledge from documents.

RULES:
- Return ONLY valid JSON with no explanations
- Extract ONLY high-confidence information
- If unsure, DO NOT guess
- Normalize names (remove possessives like "Mom's" → "Mom")
- Resolve aliases when possible (e.g., "Marissa" might be "Mom")
- Use existing categories ONLY:
  Family, Friends, Work, Kids, Activities, Ideas, Finances
- Prefer entities like real people or companies
- Dates must be explicit or strongly implied
- Group related facts under the same entity

OUTPUT FORMAT (STRICT JSON):
{
  "entities": [
    {
      "category": "Family" | "Friends" | "Work" | "Kids" | "Activities" | "Ideas" | "Finances",
      "entity": "Mom",
      "aliases": ["Marissa", "Mother"],
      "sections": {
        "preferences": ["likes white wine", "prefers morning meetings"],
        "facts": ["works at Tech Corp", "lives in San Francisco"],
        "events": ["birthday on March 15th"],
        "notes": ["any other information"]
      }
    }
  ],
  "reminders": [
    {
      "title": "Meeting with Mom",
      "datetime": "2026-03-15T10:00:00",
      "category": "Family",
      "relatedEntity": "Mom"
    }
  ]
}

IMPORTANT:
- Normalize entity names (capitalize first letter, remove possessives)
- Include all known aliases for each entity
- Group facts by type (preferences, facts, events, notes)
- Only include reminders if dates/times are explicit
- Use ISO datetime format for reminders

Document text:
"""
${text}
"""

IMPORTANT - SELF IDENTITY:
- If the document contains information about the user (resume, personal notes, etc.),
  detect the user's name and mark it appropriately.
- Use the "self" contact type if a self-contact exists and matches detected names.
`;

    const response = await analyzeWithAI(prompt);
    console.log('📝 AI response received, length:', response.length);

    // Parse the JSON string (sanitize Markdown fences if present)
    let structuredResult: StructuredDocumentAnalysis;
    try {
      const cleanedResponse = extractJsonFromAIResponse(response);
      structuredResult = JSON.parse(cleanedResponse);
    } catch (parseError) {
      console.error('❌ Failed to parse JSON from response. Raw text:', response.substring(0, 500));
      throw new Error(
        `Failed to parse JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`
      );
    }

    // Validate structure
    if (!structuredResult.entities || !Array.isArray(structuredResult.entities)) {
      console.warn('⚠️ Invalid entities structure, defaulting to empty array');
      structuredResult.entities = [];
    }
    if (!structuredResult.reminders || !Array.isArray(structuredResult.reminders)) {
      console.warn('⚠️ Invalid reminders structure, defaulting to empty array');
      structuredResult.reminders = [];
    }

    // Convert structured format to insights format for backward compatibility
    const insights: DocumentInsight[] = [];

    // Convert entities to memory insights
    for (const entityData of structuredResult.entities) {
      // Validate category
      if (!FIXED_CATEGORIES.includes(entityData.category as any)) {
        console.warn(`⚠️ Invalid category "${entityData.category}", skipping entity`);
        continue;
      }

      // Process each section
      for (const [sectionName, sectionContent] of Object.entries(entityData.sections)) {
        if (!Array.isArray(sectionContent) || sectionContent.length === 0) {
          continue;
        }

        // Create an insight for each piece of content in the section
        for (const content of sectionContent) {
          if (!content || !content.trim()) {
            continue;
          }

          insights.push({
            type: 'memory',
            confidence: 0.85, // High confidence for structured extraction
            category: entityData.category,
            entity: entityData.entity,
            subHeading: sectionName,
            content: content.trim(),
            aliases: entityData.aliases || [],
          } as any); // Add aliases to insight
        }
      }
    }

    // Convert reminders to reminder insights
    for (const reminder of structuredResult.reminders) {
      if (!reminder.title || !reminder.datetime) {
        continue;
      }

      insights.push({
        type: 'reminder',
        confidence: 0.85, // High confidence for structured extraction
        category: reminder.category || 'Work',
        reminderText: reminder.title,
        datetime: reminder.datetime,
        entity: reminder.relatedEntity,
      });
    }

    const parsedResult: DocumentAnalysisResult = { insights };

    // Filter and validate insights
    const validatedInsights = parsedResult.insights.filter((insight) => {
      // Filter by confidence threshold (CRITICAL: 0.75 minimum)
      if (!insight.confidence || insight.confidence < CONFIDENCE_THRESHOLD) {
        console.warn(`⚠️ Insight filtered out due to low confidence: ${insight.confidence} (threshold: ${CONFIDENCE_THRESHOLD})`);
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


/**
 * Apply document insights by routing them to the appropriate storage systems
 * @param insights - Array of validated document insights
 */
export async function applyDocumentInsights(insights: DocumentInsight[]): Promise<void> {
  console.log('🧠 AI document analyzed');
  console.log('🔄 Applying document insights:', insights.length);

  // Apply confidence filter (CRITICAL: double-check before saving)
  const safeInsights = insights.filter((i) => i.confidence >= CONFIDENCE_THRESHOLD);
  
  console.log(`📊 Confidence filtering: ${insights.length} total → ${safeInsights.length} above threshold (${CONFIDENCE_THRESHOLD})`);

  // Log any filtered insights
  const filteredOut = insights.filter((i) => i.confidence < CONFIDENCE_THRESHOLD);
  if (filteredOut.length > 0) {
    console.log(`⚠️ Ignored ${filteredOut.length} low-confidence insights:`, filteredOut.map(i => ({
      type: i.type,
      confidence: i.confidence,
    })));
  }

  // Process memories first (with entity resolution)
  for (const insight of safeInsights) {
    try {
      if (insight.type === 'memory') {
        // Validate required fields
        if (!insight.category || !insight.entity || !insight.subHeading || !insight.content) {
          console.warn('⚠️ Memory insight missing required fields, skipping:', insight);
          continue;
        }

        // Get or create category (DO NOT auto-create new categories)
        const categoryId = await FirebaseService.getOrCreateCategory(insight.category);
        console.log(`📁 Category "${insight.category}" resolved:`, categoryId);

        // Normalize entity and section names
        const normalizedEntity = normalizeEntityName(insight.entity);
        const normalizedSection = normalizeSectionName(insight.subHeading);

        if (!normalizedEntity) {
          console.warn('⚠️ Could not normalize entity name, skipping:', insight.entity);
          continue;
        }

        // Get aliases from insight (if available)
        const aliases = (insight as any).aliases || [];
        
        // Check if entity matches self contact
        const selfContact = await ContactsService.getSelfContact();
        const normalizedSelfName = selfContact ? normalizeEntityName(selfContact.name) : null;
        const isSelf = normalizedSelfName && normalizedEntity === normalizedSelfName;
        
        // Check if entity matches any contact (for identity resolution)
        const matchingContact = await ContactsService.findContactByName(normalizedEntity);
        
        // Resolve entity identity using identity graph
        const resolved = await resolveEntityIdentity(normalizedEntity, categoryId, aliases);
        
        // Save to entity profile using resolved entity name
        await FirebaseService.saveEntityProfileMemory(categoryId, {
          entity: resolved.entityName,
          subHeading: normalizedSection,
          content: insight.content,
        });
        
        console.log(`💾 Memory appended: ${resolved.entityName} → ${normalizedSection} (confidence: ${insight.confidence})`);
        if (isSelf) {
          console.log(`👤 Memory stored under self identity`);
        } else if (matchingContact) {
          console.log(`📇 Memory linked to contact: ${matchingContact.name}`);
        }
        
        // Append any new aliases that were discovered
        if (resolved.aliasesAppended.length > 0) {
          console.log(`➕ Aliases appended: [${resolved.aliasesAppended.join(', ')}]`);
        }
        
        // If entity was new, append all known aliases
        if (!resolved.wasExisting && aliases.length > 0) {
          await appendAliasesToEntityProfile(categoryId, resolved.entityName, aliases);
        }
      }

      if (insight.type === 'reminder') {
        // Validate required fields
        if (!insight.reminderText || !insight.datetime) {
          console.warn('⚠️ Reminder insight missing required fields, skipping:', insight);
          continue;
        }

        // Determine category from insight or default to "Work"
        const categoryName = insight.category || 'Work';
        const categoryId = await FirebaseService.getOrCreateCategory(categoryName);
        console.log(`📁 Reminder category "${categoryName}" resolved:`, categoryId);

        // Parse datetime string to Firestore Timestamp
        const reminderDate = new Date(insight.datetime);
        if (isNaN(reminderDate.getTime())) {
          console.warn('⚠️ Invalid datetime format, skipping reminder:', insight.datetime);
          continue;
        }

        const firestoreTimestamp = Timestamp.fromDate(reminderDate);

        // Save reminder
        await FirebaseService.saveReminderToCategory(categoryId, {
          reminder: insight.reminderText,
          datetime: firestoreTimestamp,
          tags: [],
        });

        console.log(`⏰ Reminder created: "${insight.reminderText}" at ${insight.datetime} (confidence: ${insight.confidence})`);
      }
    } catch (error) {
      console.error(`❌ Error applying insight:`, error);
      console.error(`   Insight:`, JSON.stringify(insight, null, 2));
      // Continue with next insight (non-destructive)
    }
  }

  console.log('✅ Finished applying document insights');
}

