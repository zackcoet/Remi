/**
 * JSON Extractor Utility
 * Safely extracts JSON from AI responses that may be wrapped in Markdown code fences
 */

/**
 * Extract JSON from AI response text, removing Markdown code fences if present
 * @param responseText - The raw AI response text
 * @returns Clean JSON string ready for parsing
 */
export function extractJsonFromAIResponse(responseText: string): string {
  if (!responseText || typeof responseText !== 'string') {
    return responseText;
  }

  let cleaned = responseText.trim();

  // Remove Markdown code fences (```json ... ``` or ``` ... ```)
  // Match patterns like: ```json\n...\n``` or ```\n...\n```
  const markdownFenceRegex = /^```(?:json)?\s*\n?([\s\S]*?)\n?```\s*$/;
  const match = cleaned.match(markdownFenceRegex);

  if (match && match[1]) {
    // Extract content between fences
    cleaned = match[1].trim();
  } else {
    // No fences found, but check for leading/trailing backticks
    // Handle cases like: ```json\n{...}\n``` on separate lines
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '').trim();
  }

  return cleaned;
}

