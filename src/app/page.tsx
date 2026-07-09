import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import Hero from '@/components/home/Hero';
import TrustBadges from '@/components/home/TrustBadges';
import CategoryGrid from '@/components/home/CategoryGrid';
import BookGrid from '@/components/books/BookGrid';

export default async function HomePage() {
  const supabase = await createClient();

  const { data: books } = await supabase
    .from('books')
    .select(`
      *,
      book_images (id, image_url, sort_order),
      seller:users!books_seller_id_fkey (id, name, location)
    `)
    .eq('status', 'available')
    .order('created_at', { ascending: false })
    .limit(8);

  return (
    <>
      <Hero />
      <TrustBadges />
      <CategoryGrid />

      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-sage-800">
                Newly listed books
              </h2>
              <p className="mt-2 text-sage-500">
                Fresh finds from our community of readers
              </p>
            </div>
            <Link href="/browse" className="btn-ghost hidden sm:inline-flex">
              View all &rarr;
            </Link>
          </div>
          <BookGrid
            books={books ?? []}
            emptyMessage="No books listed yet. Be the first to sell!"
          />
          <div className="mt-8 text-center sm:hidden">
            <Link href="/browse" className="btn-secondary">
              View all books
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
