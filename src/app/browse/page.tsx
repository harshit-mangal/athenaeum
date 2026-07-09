import { Suspense } from 'react';
import BookFilters, { BrowseResults } from '@/components/books/BookFilters';

export const metadata = {
  title: 'Browse Books — Athenaeum',
};

export default function BrowsePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-sage-800">
          Browse books
        </h1>
        <p className="mt-2 text-sage-500">
          Discover pre-loved books from readers in your community
        </p>
      </div>

      <div className="grid lg:grid-cols-[260px_1fr] gap-8">
        <Suspense fallback={null}>
          <BookFilters />
        </Suspense>
        <div>
          <Suspense fallback={<div className="text-sage-500">Loading books...</div>}>
            <BrowseResults />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
