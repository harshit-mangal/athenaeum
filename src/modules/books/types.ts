import { Book, BookCategory, BookCondition, BookStatus, BookImage } from '@/lib/types';
import { PaginationParams } from '../common/result';

export type { Book, BookCategory, BookCondition, BookStatus, BookImage };

export interface BookSearchFilters extends PaginationParams {
  q?: string;
  category?: BookCategory;
  condition?: BookCondition;
  minPrice?: number;
  maxPrice?: number;
  location?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc';
}

export type { CreateBookInput, UpdateBookInput } from './schemas';
