'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Book, BookCategory, BookCondition } from '@/lib/types';
import { CATEGORIES, CONDITIONS } from '@/lib/constants';
import BookGrid from '@/components/books/BookGrid';

export default function BookFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const category = (searchParams.get('category') ?? '') as BookCategory | '';
  const condition = (searchParams.get('condition') ?? '') as BookCondition | '';
  const minPrice = searchParams.get('minPrice') ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? '';
  const location = searchParams.get('location') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const q = searchParams.get('q') ?? '';

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      });
      router.push(`/browse?${params.toString()}`);
    },
    [router, searchParams]
  );

  const clearFilters = () => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    router.push(`/browse?${params.toString()}`);
    setMobileFiltersOpen(false);
  };

  const hasActiveFilters = category || condition || minPrice || maxPrice || location;

  const filterContent = (
    <div className="space-y-5">
      <div>
        <label className="label">Category</label>
        <select
          value={category}
          onChange={(e) => updateParams({ category: e.target.value })}
          className="input-field"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label">Condition</label>
        <select
          value={condition}
          onChange={(e) => updateParams({ condition: e.target.value })}
          className="input-field"
        >
          <option value="">Any condition</option>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label">Price range</label>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateParams({ minPrice: e.target.value })}
            className="input-field"
            min="0"
          />
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateParams({ maxPrice: e.target.value })}
            className="input-field"
            min="0"
          />
        </div>
      </div>

      <div>
        <label className="label">Location</label>
        <input
          type="text"
          placeholder="City or region"
          value={location}
          onChange={(e) => updateParams({ location: e.target.value })}
          className="input-field"
        />
      </div>

      <div>
        <label className="label">Sort by</label>
        <select
          value={sort}
          onChange={(e) => updateParams({ sort: e.target.value })}
          className="input-field"
        >
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>

      {hasActiveFilters && (
        <button onClick={clearFilters} className="btn-ghost w-full text-sm">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <>
      <button
        className="lg:hidden btn-secondary w-full mb-4"
        onClick={() => setMobileFiltersOpen(true)}
      >
        <SlidersHorizontal className="h-4 w-4 mr-2" />
        Filters
        {hasActiveFilters && (
          <span className="ml-2 bg-sage-600 text-white text-xs px-2 py-0.5 rounded-full">
            Active
          </span>
        )}
      </button>

      <aside className="hidden lg:block card p-5 h-fit sticky top-24">
        <h2 className="font-medium text-sage-800 mb-4">Filters</h2>
        {filterContent}
      </aside>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileFiltersOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-80 max-w-full bg-white p-6 overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-medium text-sage-800 text-lg">Filters</h2>
              <button onClick={() => setMobileFiltersOpen(false)} className="btn-ghost p-1">
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterContent}
          </div>
        </div>
      )}
    </>
  );
}

export function BrowseResults() {
  const searchParams = useSearchParams();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const condition = searchParams.get('condition') ?? '';
  const minPrice = searchParams.get('minPrice') ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? '';
  const location = searchParams.get('location') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';

  useEffect(() => {
    async function fetchBooks() {
      setLoading(true);

      let query = supabase
        .from('books')
        .select(`
          *,
          book_images (id, image_url, sort_order),
          seller:users!books_seller_id_fkey (id, name, location)
        `)
        .eq('status', 'available');

      if (q) {
        query = query.or(`title.ilike.%${q}%,author.ilike.%${q}%`);
      }
      if (category) query = query.eq('category', category);
      if (condition) query = query.eq('condition', condition);
      if (minPrice) query = query.gte('price', parseFloat(minPrice));
      if (maxPrice) query = query.lte('price', parseFloat(maxPrice));

      if (sort === 'price_asc') {
        query = query.order('price', { ascending: true });
      } else if (sort === 'price_desc') {
        query = query.order('price', { ascending: false });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      const { data } = await query;

      let filtered = data ?? [];
      if (location) {
        filtered = filtered.filter((book) =>
          book.seller?.location?.toLowerCase().includes(location.toLowerCase())
        );
      }

      setBooks(filtered);
      setLoading(false);
    }

    fetchBooks();
  }, [q, category, condition, minPrice, maxPrice, location, sort, supabase]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card animate-pulse">
            <div className="aspect-[3/4] bg-sage-100" />
            <div className="p-4 space-y-2">
              <div className="h-4 bg-sage-100 rounded" />
              <div className="h-3 bg-sage-100 rounded w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <BookGrid
      books={books}
      emptyMessage={
        q
          ? `No books found for "${q}". Try a different search.`
          : 'No books match your filters.'
      }
    />
  );
}
