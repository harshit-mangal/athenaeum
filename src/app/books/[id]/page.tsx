import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { MapPin, Star } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { formatPrice, formatDate, getBookCoverUrl } from '@/lib/utils';
import WishlistButton from '@/components/books/WishlistButton';
import MessageSellerButton from '@/components/books/MessageSellerButton';

interface BookDetailPageProps {
  params: { id: string };
}

export default async function BookDetailPage({ params }: BookDetailPageProps) {
  const supabase = await createClient();

  const { data: book } = await supabase
    .from('books')
    .select(`
      *,
      book_images (id, image_url, sort_order),
      seller:users!books_seller_id_fkey (id, name, avatar_url, location, bio, rating, rating_count)
    `)
    .eq('id', params.id)
    .single();

  if (!book) notFound();

  const { data: { user } } = await supabase.auth.getUser();
  let isWishlisted = false;
  if (user) {
    const { data: wishlist } = await supabase
      .from('wishlists')
      .select('id')
      .eq('user_id', user.id)
      .eq('book_id', book.id)
      .single();
    isWishlisted = !!wishlist;
  }

  const images = book.book_images?.sort(
    (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
  ) ?? [];
  const coverUrl = getBookCoverUrl(images);
  const isSold = book.status === 'sold';
  const isOwner = user?.id === book.seller_id;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
        <div>
          <div className="relative aspect-[3/4] bg-sage-100 rounded-2xl overflow-hidden">
            <Image
              src={coverUrl}
              alt={book.title}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
            {isSold && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="bg-white text-sage-800 px-4 py-2 rounded-full text-lg font-medium">
                  Sold
                </span>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto">
              {images.map((img: { id: string; image_url: string }) => (
                <div key={img.id} className="relative w-20 h-28 flex-shrink-0 rounded-lg overflow-hidden border border-sage-200">
                  <Image src={img.image_url} alt="" fill className="object-cover" sizes="80px" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-sm text-sage-500 bg-sage-50 px-3 py-1 rounded-full">
                {book.category}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-sage-800 mt-3">
                {book.title}
              </h1>
              <p className="text-lg text-sage-600 mt-1">by {book.author}</p>
            </div>
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-sage-700">
              {formatPrice(book.price)}
            </span>
            <span className="text-sm text-sage-500 bg-sage-50 px-3 py-1 rounded-full">
              {book.condition}
            </span>
          </div>

          {book.isbn && (
            <p className="mt-3 text-sm text-sage-500">ISBN: {book.isbn}</p>
          )}

          {book.description && (
            <div className="mt-6">
              <h2 className="font-medium text-sage-800 mb-2">Description</h2>
              <p className="text-sage-600 leading-relaxed whitespace-pre-wrap">
                {book.description}
              </p>
            </div>
          )}

          <p className="mt-4 text-sm text-sage-400">
            Listed {formatDate(book.created_at)}
          </p>

          {!isSold && !isOwner && (
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <MessageSellerButton bookId={book.id} sellerId={book.seller_id} />
              <WishlistButton bookId={book.id} initialWishlisted={isWishlisted} />
            </div>
          )}

          {book.seller && (
            <div className="card p-5 mt-8">
              <h2 className="font-medium text-sage-800 mb-3">Seller</h2>
              <Link
                href={`/profile/${book.seller.id}`}
                className="flex items-center gap-3 group"
              >
                <div className="w-12 h-12 rounded-full bg-sage-200 flex items-center justify-center text-sage-600 font-medium text-lg overflow-hidden">
                  {book.seller.avatar_url ? (
                    <Image
                      src={book.seller.avatar_url}
                      alt={book.seller.name}
                      width={48}
                      height={48}
                      className="object-cover"
                    />
                  ) : (
                    book.seller.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <p className="font-medium text-sage-800 group-hover:text-sage-600 transition-colors">
                    {book.seller.name}
                  </p>
                  {book.seller.location && (
                    <p className="text-sm text-sage-500 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {book.seller.location}
                    </p>
                  )}
                  {book.seller.rating_count > 0 && (
                    <p className="text-sm text-sage-500 flex items-center gap-1">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {book.seller.rating.toFixed(1)} ({book.seller.rating_count} reviews)
                    </p>
                  )}
                </div>
              </Link>
              {book.seller.bio && (
                <p className="mt-3 text-sm text-sage-500">{book.seller.bio}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
