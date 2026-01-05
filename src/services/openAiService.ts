/**
 * OpenAI Service - Minimal client using Responses API
 * Uses fetch instead of the openai npm package to avoid bundler issues
 */

// TEMPORARY DEBUG: Log OpenAI key prefix
console.log("OPENAI KEY PREFIX:", process.env.EXPO_PUBLIC_OPENAI_API_KEY?.slice(0, 10));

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

