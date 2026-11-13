import { callGeminiApi } from './gemini.service';
import { AiListingSuggestion } from '../types';
import { BookCategory, BookCondition } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { Result, ok } from '@/modules/common/result';

/**
 * AI Listing Assistant
 * Generates polished title, rich description, keywords, and estimated price range.
 * Never publishes directly—returns suggestions for seller verification.
 */
export async function generateListingSuggestions(params: {
  rawTitle: string;
  author?: string;
  condition?: BookCondition;
  notes?: string;
}): Promise<Result<AiListingSuggestion>> {
  const DISCLAIMER = 'Suggested price range is an AI-generated marketplace estimate. Actual value depends on edition, binding, and local demand.';

  const prompt = `You are a secondhand book listing specialist on Athenaeum.
Given:
- Title: "${params.rawTitle}"
- Author: "${params.author || 'Unknown'}"
- Condition: "${params.condition || 'Good'}"
- Seller notes: "${params.notes || 'None'}"

Allowed categories: ${JSON.stringify(CATEGORIES)}

Provide a JSON object with:
1. "suggestedTitle": clean, capitalized title
2. "suggestedDescription": attractive 2-3 sentence description highlighting condition and reader appeal
3. "suggestedCategory": one of the allowed categories
4. "suggestedKeywords": array of 3-5 search keywords
5. "suggestedPriceRange": {"min": number, "max": number, "currency": "USD"}
Output ONLY the raw JSON object.`;

  const geminiResult = await callGeminiApi(prompt);

  if (geminiResult.success) {
    try {
      const cleaned = geminiResult.data.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned);

      const category = CATEGORIES.includes(parsed.suggestedCategory)
        ? (parsed.suggestedCategory as BookCategory)
        : 'Fiction';

      return ok({
        suggestedTitle: parsed.suggestedTitle || params.rawTitle,
        suggestedDescription: parsed.suggestedDescription || `A well-kept copy of ${params.rawTitle} in ${params.condition || 'good'} condition.`,
        suggestedCategory: category,
        suggestedKeywords: Array.isArray(parsed.suggestedKeywords) ? parsed.suggestedKeywords : ['secondhand book', 'reading'],
        suggestedPriceRange: {
          min: typeof parsed.suggestedPriceRange?.min === 'number' ? parsed.suggestedPriceRange.min : 5.0,
          max: typeof parsed.suggestedPriceRange?.max === 'number' ? parsed.suggestedPriceRange.max : 15.0,
          currency: 'USD',
        },
        disclaimer: DISCLAIMER,
      });
    } catch {
      // Fallback to local heuristic suggestion
    }
  }

  // Graceful heuristic fallback
  return ok({
    suggestedTitle: params.rawTitle.trim(),
    suggestedDescription: `Pre-loved copy of ${params.rawTitle}${params.author ? ` by ${params.author}` : ''}. Condition: ${params.condition || 'Good'}.${params.notes ? ` Notes: ${params.notes}` : ''}`,
    suggestedCategory: 'Fiction',
    suggestedKeywords: ['secondhand', 'book', 'paperback'],
    suggestedPriceRange: {
      min: params.condition === 'New' ? 12.0 : params.condition === 'Like New' ? 9.0 : 5.0,
      max: params.condition === 'New' ? 20.0 : params.condition === 'Like New' ? 15.0 : 10.0,
      currency: 'USD',
    },
    disclaimer: DISCLAIMER,
  });
}
