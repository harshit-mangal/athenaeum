import { Book } from '@/lib/types';
import BookCard from './BookCard';

interface BookGridProps {
  books: Book[];
  emptyMessage?: string;
}

export default function BookGrid({
  books,
  emptyMessage = 'No books found.',
}: BookGridProps) {
  if (books.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-sage-500 text-lg">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {books.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  );
}
