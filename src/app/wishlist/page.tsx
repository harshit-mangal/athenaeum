import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Book } from '@/lib/types';
import BookGrid from '@/components/books/BookGrid';

export const metadata = {
  title: 'Wishlist — Athenaeum',
};

export const dynamic = 'force-dynamic';

export default async function WishlistPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/auth/login');

  const { data: wishlists } = await supabase
    .from('wishlists')
    .select(`
      book:books (
        *,
        book_images (id, image_url, sort_order),
        seller:users!books_seller_id_fkey (id, name, location)
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const books: Book[] = [];
  for (const w of wishlists ?? []) {
    const book = w.book as Book | Book[] | null;
    if (book && !Array.isArray(book)) books.push(book);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <h1 className="font-serif text-3xl sm:text-4xl font-bold text-sage-800 mb-2">
        Wishlist
      </h1>
      <p className="text-sage-500 mb-8">Books you&apos;ve saved for later</p>
      <BookGrid
        books={books}
        emptyMessage="Your wishlist is empty. Browse books to save your favorites!"
      />
    </div>
  );
}
