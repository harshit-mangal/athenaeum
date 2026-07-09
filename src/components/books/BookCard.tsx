import Link from 'next/link';
import Image from 'next/image';
import { Heart } from 'lucide-react';
import { Book } from '@/lib/types';
import { formatPrice, getBookCoverUrl } from '@/lib/utils';

interface BookCardProps {
  book: Book;
  showWishlist?: boolean;
}

export default function BookCard({ book, showWishlist = true }: BookCardProps) {
  const coverUrl = getBookCoverUrl(book.book_images);
  const isSold = book.status === 'sold';

  return (
    <Link href={`/books/${book.id}`} className="group block">
      <article className="card overflow-hidden transition-shadow hover:shadow-md">
        <div className="relative aspect-[3/4] bg-sage-100 overflow-hidden">
          <Image
            src={coverUrl}
            alt={book.title}
            fill
            className="object-cover transition-transform group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
          {isSold && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="bg-white text-sage-800 px-3 py-1 rounded-full text-sm font-medium">
                Sold
              </span>
            </div>
          )}
          {showWishlist && !isSold && (
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="bg-white/90 p-1.5 rounded-full shadow-sm">
                <Heart className="h-4 w-4 text-sage-600" />
              </span>
            </div>
          )}
        </div>
        <div className="p-4">
          <h3 className="font-medium text-foreground line-clamp-1 group-hover:text-sage-700 transition-colors">
            {book.title}
          </h3>
          <p className="text-sm text-sage-500 mt-0.5 line-clamp-1">{book.author}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="font-semibold text-sage-700">{formatPrice(book.price)}</span>
            <span className="text-xs text-sage-400 bg-sage-50 px-2 py-0.5 rounded-full">
              {book.condition}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
