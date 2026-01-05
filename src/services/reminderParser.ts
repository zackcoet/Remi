/**
 * Reminder Parser Service
 * Uses OpenAI Responses API to parse natural language reminder text into structured data
 */

import { extractJsonFromAIResponse } from "../utils/jsonExtractor";

export type ParsedReminder = {
  reminder: string | null;
  datetime: string | null;
  memory: {
    category: string | null; // Top-level category: "Family", "Friends", "Work", etc.
    entity: string | null; // Entity name within category: "Mom", "Dad", "Sarah", etc.
    subHeading: string | null; // Sub-heading: "Preferences", "Birthday", "Habits", etc.
    title: string | null; // Full title: "Mom - Preferences" or just "Mom"
    content: string | null; // The actual memory content
  };
  tags: string[];
};

/**
 * Parse natural language reminder text into structured JSON using OpenAI
 * @param input - The user's natural language reminder text
 * @returns Parsed reminder object with structured data
 * @throws Error if API key is missing or request fails
 */
export async function parseReminderText(input: string): Promise<ParsedReminder> {
  const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

  if (!OPENAI_API_KEY) {
    throw new Error("EXPO_PUBLIC_OPENAI_API_KEY is missing from environment variables");
  }

  if (!input || !input.trim()) {
    throw new Error("Input text cannot be empty");
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: [
          {
            role: "system",
            content: "You are Remi AI. Extract structured meaning from the user's text. Return ONLY valid JSON with no explanation."
          },
          {
            role: "user",
            content: `User input: "${input}"

Return ONLY valid JSON with no explanation.

Required fields:
- "reminder": If the message includes an instruction to do something at a time (string or null).
- "datetime": Local date and time in format "YYYY-MM-DD HH:mm" (e.g., "2025-11-27 11:00") if a time is mentioned (string or null).
  IMPORTANT: Use LOCAL time, NOT UTC. Do NOT include timezone suffix (no "Z" or "+00:00").

MEMORY DETECTION:
If the message contains a personal memory to store, return a SINGLE memory block with structured fields:
{
  "category": Top-level category from: "Family", "Friends", "Work", "Kids", "Activities", "Ideas", "Finances" (or null if unclear),
  "entity": Person/entity name like "Mom", "Dad", "Sarah", "John" (or null if not about a person),
  "subHeading": Sub-heading that categorizes the type of information. Common sub-headings:
    - "Preferences" (for likes, dislikes, favorites, preferences: "likes white wine", "favorite color is blue", "prefers tea over coffee")
    - "Birthday" (for birthdays, anniversaries, dates)
    - "Important Info" (for medical info, allergies, important facts)
    - "Habits" (for routines, habits, behaviors)
    - "Notes" (for general notes, observations, other info)
    (or null if no clear sub-heading)
  "title": Full title combining entity and sub-heading, e.g., "Mom - Preferences" or just "Mom" if no sub-heading,
  "content": The actual memory fact, e.g., "likes white wine" or "birthday is March 15th"
}

EXAMPLES:
- "my mom likes white wine" → category: "Family", entity: "Mom", subHeading: "Preferences", title: "Mom - Preferences", content: "likes white wine"
- "mom prefers tea" → category: "Family", entity: "Mom", subHeading: "Preferences", title: "Mom - Preferences", content: "prefers tea"
- "dad's favorite color is blue" → category: "Family", entity: "Dad", subHeading: "Preferences", title: "Dad - Preferences", content: "favorite color is blue"
- "Sarah's birthday is March 15" → category: "Friends", entity: "Sarah", subHeading: "Birthday", title: "Sarah - Birthday", content: "birthday is March 15th"
- "mom takes heart medication at 11am" → category: "Family", entity: "Mom", subHeading: "Important Info", title: "Mom - Important Info", content: "takes heart medication at 11am"
- "work meeting at 3pm" → category: "Work", entity: null, subHeading: null, title: "Work Meeting", content: "meeting at 3pm"

CRITICAL RULES FOR SUB-HEADINGS:
- If text mentions "likes", "prefers", "favorite", "dislikes", "hates", "enjoys" → subHeading MUST be "Preferences"
- If text mentions "birthday", "anniversary", "born" → subHeading MUST be "Birthday"
- If text mentions medical info, allergies, medications, important facts → subHeading MUST be "Important Info"
- If text mentions routines, habits, behaviors → subHeading MUST be "Habits"
- For person-related memories, ALWAYS try to assign a subHeading (default to "Preferences" if it's about likes/dislikes)

IMPORTANT:
- Return ONLY ONE memory block, not multiple
- category should be one of the preset categories if the memory fits, otherwise null
- entity should be the person's name or relationship (Mom, Dad, Sarah, etc.)
- subHeading should ALWAYS be assigned for person-related memories when possible (especially "Preferences" for likes/dislikes)
- title should combine entity and sub-heading when both exist, or just entity/sub-heading if only one exists
- content should be the actual fact without repeating the entity name

Output MUST be pure JSON in this exact shape:
{
  "reminder": string | null,
  "datetime": string | null (format: "YYYY-MM-DD HH:mm" in LOCAL time, e.g., "2025-11-27 11:00"),
  "memory": {
    "category": string | null,
    "entity": string | null,
    "subHeading": string | null,
    "title": string | null,
    "content": string | null
  },
  "tags": string[]
}`
          }
        ]
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const json = await response.json();
    console.log("🔍 Raw reminder parse response:", JSON.stringify(json, null, 2));

    // Extract the text content from the first output item
    if (!json.output || !Array.isArray(json.output) || json.output.length === 0) {
      throw new Error("Invalid response structure: missing output array");
    }

    const firstOutput = json.output[0];
    if (!firstOutput.content || !Array.isArray(firstOutput.content)) {
      throw new Error("Invalid response structure: missing content array in output");
    }

    // Find the object where type === "output_text"
    const textContent = firstOutput.content.find((item: any) => item.type === "output_text");
    if (!textContent || !textContent.text) {
      throw new Error("Invalid response structure: missing output_text in content");
    }

    const text = textContent.text.trim();

    // Parse the JSON string (sanitize Markdown fences if present)
    let parsed: ParsedReminder;
    try {
      const cleanedText = extractJsonFromAIResponse(text);
      parsed = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error("❌ Failed to parse JSON from response. Raw text:", text);
      throw new Error(`Failed to parse JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`);
    }

    // Validate the parsed data structure
    if (!parsed.memory || !parsed.tags) {
      throw new Error("Invalid response structure: missing required fields");
    }

    // Ensure memory object exists with correct structure
    if (!parsed.memory.category && !parsed.memory.entity && !parsed.memory.title && !parsed.memory.content) {
      parsed.memory = { category: null, entity: null, subHeading: null, title: null, content: null };
    }
    
    // Ensure all memory fields exist
    if (!parsed.memory.entity) parsed.memory.entity = null;
    if (!parsed.memory.subHeading) parsed.memory.subHeading = null;

    // reminder, datetime, and memory fields can be null
    return parsed;
  } catch (error) {
    console.error("Error parsing reminder text:", error);
    throw error;
  }
}
