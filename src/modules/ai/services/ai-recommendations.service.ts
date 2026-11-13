import type { SupabaseClient } from '@supabase/supabase-js';
import { Book } from '@/lib/types';
import { AiRecommendation } from '../types';
import { Result, ok, fail } from '@/modules/common/result';

/**
 * Personalized Book Recommendations
 * Recommends available secondhand books grounded in the user's saved wishlist and interests.
 * Never invents books.
 */
export async function getPersonalizedRecommendations(
  supabase: SupabaseClient,
  userId: string,
  limit: number = 6
): Promise<Result<AiRecommendation[]>> {
  try {
    // 1. Fetch user's wishlist categories
    const { data: wishlists } = await supabase
      .from('wishlists')
      .select('book_id, book:books(id, category, author)')
      .eq('user_id', userId);

    const savedCategories = new Set<string>();
    const savedBookIds = new Set<string>();

    if (wishlists && wishlists.length > 0) {
      for (const item of wishlists) {
        savedBookIds.add(item.book_id);
        const b = item.book as { id?: string; category?: string; author?: string } | null;
        if (b?.category) savedCategories.add(b.category);
      }
    }

    // 2. Query available books matching user's preferred categories
    let query = supabase
      .from('books')
      .select(`
        *,
        book_images (id, image_url, sort_order),
        seller:users!books_seller_id_fkey (id, name, location)
      `)
      .eq('status', 'available')
      .neq('seller_id', userId); // Don't recommend own books

    if (savedCategories.size > 0) {
      query = query.in('category', Array.from(savedCategories));
    }

    const { data: availableBooks, error } = await query
      .order('created_at', { ascending: false })
      .limit(limit * 2);

    if (error) {
      return fail(error.message);
    }

    const items = (availableBooks as Book[]) ?? [];
    // Exclude books already on wishlist
    const candidates = items.filter((b) => !savedBookIds.has(b.id)).slice(0, limit);

    const recommendations: AiRecommendation[] = candidates.map((book) => ({
      book,
      reason: savedCategories.has(book.category)
        ? `Recommended because you enjoy ${book.category} books`
        : 'Popular community recommendation',
    }));

    return ok(recommendations);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to generate recommendations');
  }
}
