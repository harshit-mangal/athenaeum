import { Result, ok, fail } from '@/modules/common/result';

/**
 * Gemini Free-Tier Service
 * Calls Google Gemini REST API using native server fetch.
 * Preserves free-tier limits, keeps API keys server-side, and fails gracefully.
 */

export async function callGeminiApi(
  prompt: string,
  systemInstruction?: string
): Promise<Result<string>> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return fail('GEMINI_API_KEY is not configured. Falling back to local heuristics.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        systemInstruction: systemInstruction
          ? {
              parts: [{ text: systemInstruction }],
            }
          : undefined,
        generationConfig: {
          temperature: 0.2, // Low temperature for high factual accuracy
          maxOutputTokens: 800,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return fail(`Gemini API error (${response.status}): ${errorText.slice(0, 100)}`);
    }

    const json = await response.json();
    const candidateText =
      json?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!candidateText) {
      return fail('Empty response from Gemini API.');
    }

    return ok(candidateText.trim());
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Network error calling Gemini');
  }
}
