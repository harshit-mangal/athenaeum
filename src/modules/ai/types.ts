import { Book, BookCategory, BookCondition } from '@/lib/types';

export interface AiExtractedFilters {
  q?: string;
  category?: BookCategory;
  condition?: BookCondition;
  maxPrice?: number;
  minPrice?: number;
}

export interface AiSearchResult {
  rawQuery: string;
  extractedFilters: AiExtractedFilters;
  books: Book[];
  summary: string;
}

export interface AiListingSuggestion {
  suggestedTitle: string;
  suggestedDescription: string;
  suggestedCategory: BookCategory;
  suggestedKeywords: string[];
  suggestedPriceRange: {
    min: number;
    max: number;
    currency: string;
  };
  disclaimer: string;
}

export interface AiRecommendation {
  book: Book;
  reason: string;
}

export interface AthenaChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
}
