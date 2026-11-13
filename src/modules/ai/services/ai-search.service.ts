import type { SupabaseClient } from '@supabase/supabase-js';
import { callGeminiApi } from './gemini.service';
import { AiSearchResult, AiExtractedFilters } from '../types';
import { Book } from '@/lib/types';
import { CATEGORIES, CONDITIONS } from '@/lib/constants';
import { Result, ok, fail } from '@/modules/common/result';

/**
 * Natural Language Marketplace Book Search
 * 1. Parses natural language text into structured SQL filters.
 * 2. Queries REAL database listings from Supabase (Never invents books).
 * 3. Returns grounded marketplace results with an AI summary.
 */
export async function naturalLanguageBookSearch(
  supabase: SupabaseClient,
  userQuery: string
): Promise<Result<AiSearchResult>> {
  if (!userQuery?.trim()) {
    return fail('Search query cannot be empty.');
  }

  const raw = userQuery.trim();
  let extracted: AiExtractedFilters = {};

  // Step 1: Use Gemini or local heuristics to extract filters
  const geminiPrompt = `Analyze this user request for secondhand books: "${raw}".
Extract matching attributes as JSON with fields:
- "q": search keywords (title, author or topic)
- "category": must be one of ${JSON.stringify(CATEGORIES)} or null
- "condition": must be one of ${JSON.stringify(CONDITIONS)} or null
- "maxPrice": maximum budget number or null
- "minPrice": minimum price number or null
Respond ONLY with the raw JSON object.`;

  const geminiResult = await callGeminiApi(geminiPrompt);

  if (geminiResult.success) {
    try {
      const cleaned = geminiResult.data.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      if (parsed.q) extracted.q = parsed.q;
      if (CATEGORIES.includes(parsed.category)) extracted.category = parsed.category;
      if (CONDITIONS.includes(parsed.condition)) extracted.condition = parsed.condition;
      if (typeof parsed.maxPrice === 'number' && parsed.maxPrice > 0) extracted.maxPrice = parsed.maxPrice;
      if (typeof parsed.minPrice === 'number' && parsed.minPrice >= 0) extracted.minPrice = parsed.minPrice;
    } catch {
      // Fallback to local heuristic extraction
      extracted = extractHeuristicFilters(raw);
    }
  } else {
    // Graceful offline heuristic extraction
    extracted = extractHeuristicFilters(raw);
  }

  // Step 2: Query REAL books from Supabase
  try {
    let query = supabase
      .from('books')
      .select(`
        *,
        book_images (id, image_url, sort_order),
        seller:users!books_seller_id_fkey (id, name, location)
      `)
      .eq('status', 'available');

    if (extracted.category) query = query.eq('category', extracted.category);
    if (extracted.condition) query = query.eq('condition', extracted.condition);
    if (extracted.maxPrice) query = query.lte('price', extracted.maxPrice);
    if (extracted.minPrice) query = query.gte('price', extracted.minPrice);

    if (extracted.q) {
      query = query.or(`title.ilike.%${extracted.q}%,author.ilike.%${extracted.q}%,description.ilike.%${extracted.q}%`);
    }

    const { data: books, error } = await query.order('created_at', { ascending: false }).limit(20);

    if (error) {
      return fail(error.message);
    }

    const realBooks = (books as Book[]) ?? [];
    const count = realBooks.length;
    const summary = count > 0
      ? `Found ${count} book${count > 1 ? 's' : ''} matching your criteria in our marketplace.`
      : 'No available books in our catalog currently match these exact criteria.';

    return ok({
      rawQuery: raw,
      extractedFilters: extracted,
      books: realBooks,
      summary,
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Database search failed');
  }
}

/**
 * Local heuristic extractor when AI API is unreachable or rate-limited.
 */
function extractHeuristicFilters(text: string): AiExtractedFilters {
  const lower = text.toLowerCase();
  const filters: AiExtractedFilters = {};

  // Check category
  for (const cat of CATEGORIES) {
    if (lower.includes(cat.toLowerCase())) {
      filters.category = cat;
      break;
    }
  }

  // Check condition
  for (const cond of CONDITIONS) {
    if (lower.includes(cond.toLowerCase())) {
      filters.condition = cond;
      break;
    }
  }

  // Check max price (e.g. "under $20", "under 15", "less than 30")
  const priceMatch = lower.match(/(?:under|below|less than|\$)\s*(\d+(?:\.\d+)?)/);
  if (priceMatch) {
    filters.maxPrice = parseFloat(priceMatch[1]);
  }

  // Keywords: strip common query phrases
  const keywords = lower
    .replace(/(?:looking for|find me|i want|books?|under|below|cheap|in|condition|\$\d+)/g, '')
    .trim();
  if (keywords.length > 2) {
    filters.q = keywords;
  }

  return filters;
}
