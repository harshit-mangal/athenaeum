import type { SupabaseClient } from '@supabase/supabase-js';
import { CreateReviewInput, Review, createReviewSchema } from '../types';
import { Result, ok, fail } from '@/modules/common/result';
import { validate } from '@/modules/common/validation';

/**
 * Creates a peer review for a seller.
 * Rejects self-reviews and enforces ratings 1-5.
 */
export async function createReview(
  supabase: SupabaseClient,
  reviewerId: string,
  input: CreateReviewInput
): Promise<Result<Review>> {
  const validation = validate(createReviewSchema, input);
  if (!validation.success) {
    return validation;
  }

  if (reviewerId === input.sellerId) {
    return fail('Self-reviews are strictly prohibited.');
  }

  try {
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        seller_id: input.sellerId,
        reviewer_id: reviewerId,
        book_id: input.bookId ?? null,
        rating: input.rating,
        comment: input.comment?.trim() || null,
      })
      .select(`
        *,
        reviewer:users!reviews_reviewer_id_fkey(id, name, avatar_url)
      `)
      .single();

    if (error) {
      if (error.code === '23505') {
        return fail('You have already submitted a review for this book.');
      }
      return fail(error.message);
    }

    return ok(data as Review);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to submit review');
  }
}

/**
 * Retrieves reviews for a seller with reviewer details.
 */
export async function getSellerReviews(
  supabase: SupabaseClient,
  sellerId: string,
  limit: number = 20
): Promise<Result<Review[]>> {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select(`
        *,
        reviewer:users!reviews_reviewer_id_fkey(id, name, avatar_url)
      `)
      .eq('seller_id', sellerId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      // Pre-migration graceful fallback
      return ok([]);
    }

    return ok((data as Review[]) ?? []);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to retrieve reviews');
  }
}
