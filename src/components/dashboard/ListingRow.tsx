'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Book } from '@/lib/types';
import { formatPrice, getBookCoverUrl } from '@/lib/utils';
import MarkSoldButton from '@/components/books/MarkSoldButton';

interface ListingRowProps {
  books: Book[];
}

export default function ListingRow({ books }: ListingRowProps) {
  if (books.length === 0) {
    return (
      <div className="text-center py-8 text-sage-500">
        <p>No listings yet.</p>
        <Link href="/sell" className="btn-primary mt-4 inline-flex">
          List your first book
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {books.map((book) => (
        <div key={book.id} className="card p-4 flex items-center gap-4">
          <div className="relative w-14 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-sage-100">
            <Image
              src={getBookCoverUrl(book.book_images)}
              alt={book.title}
              fill
              className="object-cover"
              sizes="56px"
            />
          </div>
          <div className="flex-1 min-w-0">
            <Link href={`/books/${book.id}`} className="font-medium text-sage-800 hover:text-sage-600 truncate block">
              {book.title}
            </Link>
            <p className="text-sm text-sage-500">{book.author}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-medium text-sage-700">{formatPrice(book.price)}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                book.status === 'sold'
                  ? 'bg-sage-200 text-sage-600'
                  : 'bg-green-50 text-green-700'
              }`}>
                {book.status}
              </span>
            </div>
          </div>
          {book.status === 'available' && (
            <MarkSoldButton bookId={book.id} />
          )}
        </div>
      ))}
    </div>
  );
}
