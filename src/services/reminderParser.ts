/**
 * Reminder Parser Service
 * Uses OpenAI Responses API to parse natural language reminder text into structured data
 */

export type ParsedReminder = {
  reminder: string;
  datetime: string;
  memory: {
    category: string;
    fact: string;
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
            content: "You are Remi, a memory and reminder assistant. Given a user input, you MUST respond with ONLY valid JSON, no extra text, matching a specific schema."
          },
          {
            role: "user",
            content: `User input: "${input}". Return ONLY valid JSON in this exact shape:\n{\n  "reminder": string,\n  "datetime": string,\n  "memory": {\n    "category": string,\n    "fact": string\n  },\n  "tags": string[]\n}\nDo not include any explanation, markdown, or extra fields. Only the JSON object.`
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
    if (!parsed.reminder || !parsed.datetime || !parsed.memory || !parsed.tags) {
      throw new Error("Invalid response structure: missing required fields");
    }

    if (!parsed.memory.category || !parsed.memory.fact) {
      throw new Error("Invalid memory structure: missing category or fact");
    }

    return parsed;
  } catch (error) {
    console.error("Error parsing reminder text:", error);
    throw error;
  }
}
