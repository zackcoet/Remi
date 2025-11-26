/**
 * Reminder Parser Service
 * Uses OpenAI Responses API to parse natural language reminder text into structured data
 */

export type ParsedReminder = {
  reminder: string | null;
  datetime: string | null;
  memory: {
    category: string | null; // e.g., "Girlfriend", "Mom", "Work" - ONLY if AI explicitly assigns
    title: string | null; // e.g., "Girlfriend Preferences", "Birthday", etc.
    content: string | null; // natural-language fact, e.g., "Girlfriend's favorite wine is Pinot Grigio."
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
If the message contains a personal memory to store, return a SINGLE memory block:
{
  "category": "Girlfriend" (or "Mom", "Dad", "Work", etc. - ONLY if a category can be determined, otherwise null),
  "title": "Girlfriend Preferences" (or "Birthday", "Habits", etc. - clean readable title),
  "content": "Girlfriend's favorite wine is Pinot Grigio." (natural-language fact, must be clean and readable)
}

IMPORTANT:
- Return ONLY ONE memory block, not multiple
- category should be the person name (Girlfriend, Mom, Dad) or topic (Work, Health) if clear
- title should be descriptive (e.g., "Girlfriend Preferences", not just "Preferences")
- content should be a complete, natural sentence

Output MUST be pure JSON in this exact shape:
{
  "reminder": string | null,
  "datetime": string | null (format: "YYYY-MM-DD HH:mm" in LOCAL time, e.g., "2025-11-27 11:00"),
  "memory": {
    "category": string | null,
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

    // Parse the JSON string
    let parsed: ParsedReminder;
    try {
      parsed = JSON.parse(text);
    } catch (parseError) {
      console.error("❌ Failed to parse JSON from response. Raw text:", text);
      throw new Error(`Failed to parse JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`);
    }

    // Validate the parsed data structure
    if (!parsed.memory || !parsed.tags) {
      throw new Error("Invalid response structure: missing required fields");
    }

    // Ensure memory object exists with correct structure
    if (!parsed.memory.category && !parsed.memory.title && !parsed.memory.content) {
      parsed.memory = { category: null, title: null, content: null };
    }

    // reminder, datetime, and memory fields can be null
    return parsed;
  } catch (error) {
    console.error("Error parsing reminder text:", error);
    throw error;
  }
}
