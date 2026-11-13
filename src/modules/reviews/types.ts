import { z } from 'zod';

export const createReviewSchema = z
  .object({
    sellerId: z.string().uuid('Invalid seller UUID'),
    bookId: z.string().uuid('Invalid book UUID').optional().nullable(),
    rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating cannot exceed 5'),
    comment: z.string().trim().max(1000, 'Comment too long').optional().nullable(),
  });

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

export interface Review {
  id: string;
  seller_id: string;
  reviewer_id: string;
  book_id: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer?: {
    id: string;
    name: string;
    avatar_url: string | null;
  };
}
