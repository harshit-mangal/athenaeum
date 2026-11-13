import { z } from 'zod';
import { CATEGORIES, CONDITIONS } from '@/lib/constants';

export const bookCategorySchema = z.enum(
  CATEGORIES as [string, ...string[]]
);

export const bookConditionSchema = z.enum(
  CONDITIONS as [string, ...string[]]
);

export const createBookSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title too long'),
  author: z.string().trim().min(1, 'Author is required').max(150, 'Author too long'),
  isbn: z
    .string()
    .trim()
    .max(20, 'ISBN cannot exceed 20 characters')
    .nullable()
    .optional()
    .or(z.literal('')),
  category: bookCategorySchema,
  condition: bookConditionSchema,
  price: z.coerce.number().positive('Price must be greater than zero').max(10000, 'Price too high'),
  description: z.string().trim().max(3000, 'Description too long').nullable().optional().or(z.literal('')),
  images: z.array(z.string().url('Invalid image URL')).max(4, 'Maximum 4 images allowed').optional(),
});

export const updateBookSchema = createBookSchema.partial().extend({
  id: z.string().uuid('Invalid book ID'),
  status: z.enum(['available', 'sold']).optional(),
});

export const bookSearchQuerySchema = z.object({
  q: z.string().trim().optional(),
  category: bookCategorySchema.optional().or(z.literal('')),
  condition: bookConditionSchema.optional().or(z.literal('')),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  location: z.string().trim().optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type CreateBookInput = z.infer<typeof createBookSchema>;
export type UpdateBookInput = z.infer<typeof updateBookSchema>;
export type BookSearchQueryInput = z.infer<typeof bookSearchQuerySchema>;
