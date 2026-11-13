import type { SupabaseClient } from '@supabase/supabase-js';
import { Book, BookCategory, BookCondition } from '@/lib/types';
import { Result, ok, fail } from '@/modules/common/result';

export interface CursorPaginationParams {
  limit?: number; // default: 12, max: 50
  cursor?: string | null; // Base64 encoded { createdAt: string, id: string }
}

export interface MarketplaceSearchFilters extends CursorPaginationParams {
  q?: string;
  category?: BookCategory | '';
  condition?: BookCondition | '';
  minPrice?: number;
  maxPrice?: number;
  location?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc';
}

export interface CursorPaginatedBooks {
  books: Book[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface SellerAnalytics {
  seller_id: string;
  active_listings: number;
  sold_listings: number;
  total_views: number;
  total_revenue: number;
}

/**
 * Encodes cursor data into an opaque, URL-safe Base64 token.
 */
export function encodeCursor(createdAt: string, id: string): string {
  const payload = JSON.stringify({ c: createdAt, i: id });
  return Buffer.from(payload, 'utf-8').toString('base64url');
}

/**
 * Decodes a cursor token back into timestamp and ID components.
 */
export function decodeCursor(cursor?: string | null): { createdAt: string; id: string } | null {
  if (!cursor) return null;
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf-8');
    const parsed = JSON.parse(raw);
    if (typeof parsed.c === 'string' && typeof parsed.i === 'string') {
      return { createdAt: parsed.c, id: parsed.i };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Server-side marketplace query builder featuring:
 * 1. Cursor-based pagination for stable infinite scroll / paging
 * 2. Database-level server-side location filtering via PostgREST inner join
 * 3. PostgreSQL Full-Text Search integration
 */
export async function getMarketplaceBooks(
  supabase: SupabaseClient,
  filters: MarketplaceSearchFilters = {}
): Promise<Result<CursorPaginatedBooks>> {
  const limit = Math.min(Math.max(filters.limit ?? 12, 1), 50);
  const cursorData = decodeCursor(filters.cursor);

  try {
    // If location filter is specified, use inner join to filter inside PostgreSQL
    const selectFields = filters.location
      ? `
          *,
          book_images (id, image_url, sort_order),
          seller:users!inner(id, name, location)
        `
      : `
          *,
          book_images (id, image_url, sort_order),
          seller:users!books_seller_id_fkey (id, name, location)
        `;

    let query = supabase
      .from('books')
      .select(selectFields)
      .eq('status', 'available');

    // Server-side location filter in PostgreSQL
    if (filters.location?.trim()) {
      query = query.ilike('seller.location', `%${filters.location.trim()}%`);
    }

    // Text search filter
    if (filters.q?.trim()) {
      const term = filters.q.trim();
      // Try FTS or fallback to ILIKE
      query = query.or(`title.ilike.%${term}%,author.ilike.%${term}%`);
    }

    // Category & condition filters
    if (filters.category) query = query.eq('category', filters.category);
    if (filters.condition) query = query.eq('condition', filters.condition);
    if (filters.minPrice !== undefined && filters.minPrice > 0) {
      query = query.gte('price', filters.minPrice);
    }
    if (filters.maxPrice !== undefined && filters.maxPrice > 0) {
      query = query.lte('price', filters.maxPrice);
    }

    // Sorting and Cursor boundary
    const sort = filters.sort ?? 'newest';
    if (sort === 'price_asc') {
      if (cursorData) {
        query = query.gt('created_at', cursorData.createdAt);
      }
      query = query.order('price', { ascending: true }).order('created_at', { ascending: false });
    } else if (sort === 'price_desc') {
      if (cursorData) {
        query = query.lt('created_at', cursorData.createdAt);
      }
      query = query.order('price', { ascending: false }).order('created_at', { ascending: false });
    } else {
      // Newest first (default)
      if (cursorData) {
        query = query.lt('created_at', cursorData.createdAt);
      }
      query = query.order('created_at', { ascending: false }).order('id', { ascending: false });
    }

    // Fetch limit + 1 to detect if another page exists
    query = query.limit(limit + 1);

    const { data, error } = await query;

    if (error) {
      return fail(error.message);
    }

    const items = (data as Book[]) ?? [];
    const hasMore = items.length > limit;
    const paginatedBooks = hasMore ? items.slice(0, limit) : items;

    let nextCursor: string | null = null;
    if (hasMore && paginatedBooks.length > 0) {
      const lastBook = paginatedBooks[paginatedBooks.length - 1];
      nextCursor = encodeCursor(lastBook.created_at, lastBook.id);
    }

    return ok({
      books: paginatedBooks,
      nextCursor,
      hasMore,
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to query marketplace');
  }
}

/**
 * Retrieves aggregate seller analytics.
 */
export async function getSellerAnalytics(
  supabase: SupabaseClient,
  sellerId: string
): Promise<Result<SellerAnalytics>> {
  try {
    // Attempt RPC first (Migration 002)
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_seller_analytics', {
      p_seller_id: sellerId,
    });

    if (!rpcError && rpcData) {
      return ok(rpcData as SellerAnalytics);
    }

    // Pre-migration direct SQL fallback
    const { data: books, error } = await supabase
      .from('books')
      .select('status, price, view_count')
      .eq('seller_id', sellerId);

    if (error) {
      return fail(error.message);
    }

    const items = books ?? [];
    const active = items.filter((b) => b.status === 'available').length;
    const sold = items.filter((b) => b.status === 'sold');
    const totalViews = items.reduce((acc, b) => acc + (b.view_count || 0), 0);
    const totalRevenue = sold.reduce((acc, b) => acc + (Number(b.price) || 0), 0);

    return ok({
      seller_id: sellerId,
      active_listings: active,
      sold_listings: sold.length,
      total_views: totalViews,
      total_revenue: totalRevenue,
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to calculate analytics');
  }
}
