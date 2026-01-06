/**
 * OpenAI Service - Minimal client using Responses API
 * Uses fetch instead of the openai npm package to avoid bundler issues
 */

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

/**
 * Test OpenAI connection using the Responses API
 * @throws {Error} If API key is missing or request fails
 */
export async function testOpenAiConnection(): Promise<void> {
  // Check if API key is present
  if (!OPENAI_API_KEY) {
    const errorMsg = "❌ EXPO_PUBLIC_OPENAI_API_KEY is missing from environment variables";
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  try {
    // Make POST request to OpenAI Responses API
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: "You are Remi, a memory and reminders assistant. Reply with a single short sentence confirming that the OpenAI connection is working.",
      }),
    });

    // Check if response is ok
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    // Parse and log the JSON response
    const json = await response.json();
    console.log("🔗 OpenAI test response:", JSON.stringify(json, null, 2));
  } catch (error) {
    console.error("❌ Error testing OpenAI connection:", error);
    throw error;
  }
}

/**
 * Analyze text with AI using the Responses API
 * @param prompt - The prompt to send to the AI
 * @returns The AI's response text
 * @throws {Error} If API key is missing or request fails
 */
export async function analyzeWithAI(prompt: string): Promise<string> {
  // Check if API key is present
  if (!OPENAI_API_KEY) {
    const errorMsg = "❌ EXPO_PUBLIC_OPENAI_API_KEY is missing from environment variables";
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  try {
    // Make POST request to OpenAI Responses API
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: [
          {
            role: "system",
            content: "You are Remi AI. Return ONLY valid JSON with no explanation.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    // Check if response is ok
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    // Parse the JSON response
    const json = await response.json();
    
    // Extract the text content from the first output item (Responses API format)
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

    return textContent.text.trim();
  } catch (error) {
    console.error("❌ Error analyzing with AI:", error);
    throw error;
  }
}

/**
 * Get conversational response from OpenAI (for Ask Remi)
 * @param prompt - The full prompt including context and user question
 * @returns The AI's conversational response text
 * @throws {Error} If API key is missing or request fails
 */
export async function getConversationalResponse(prompt: string): Promise<string> {
  // Check if API key is present
  if (!OPENAI_API_KEY) {
    const errorMsg = "❌ EXPO_PUBLIC_OPENAI_API_KEY is missing from environment variables";
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  try {
    // Make POST request to OpenAI Responses API
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: [
          {
            role: "system",
            content: "You are Remi, a helpful and friendly memory and reminders assistant. Answer questions conversationally and naturally, based on the information provided. Be concise, helpful, and friendly.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    // Check if response is ok
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    // Parse the JSON response
    const json = await response.json();
    
    // Extract the text content from the first output item (Responses API format)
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

    return textContent.text.trim();
  } catch (error) {
    console.error("❌ Error getting conversational response:", error);
    throw error;
  }
}

