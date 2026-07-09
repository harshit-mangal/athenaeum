import { notFound } from 'next/navigation';
import Image from 'next/image';
import { MapPin, Star } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import BookGrid from '@/components/books/BookGrid';

interface ProfilePageProps {
  params: { id: string };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', params.id)
    .single();

  if (!profile) notFound();

  const { data: books } = await supabase
    .from('books')
    .select(`
      *,
      book_images (id, image_url, sort_order)
    `)
    .eq('seller_id', params.id)
    .eq('status', 'available')
    .order('created_at', { ascending: false });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="card p-6 sm:p-8 mb-10 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="w-24 h-24 rounded-full bg-sage-200 flex items-center justify-center text-sage-600 font-serif text-3xl overflow-hidden flex-shrink-0">
          {profile.avatar_url ? (
            <Image
              src={profile.avatar_url}
              alt={profile.name}
              width={96}
              height={96}
              className="object-cover"
            />
          ) : (
            profile.name.charAt(0).toUpperCase()
          )}
        </div>
        <div className="text-center sm:text-left">
          <h1 className="font-serif text-3xl font-bold text-sage-800">
            {profile.name}
          </h1>
          {profile.location && (
            <p className="text-sage-500 flex items-center gap-1 justify-center sm:justify-start mt-1">
              <MapPin className="h-4 w-4" />
              {profile.location}
            </p>
          )}
          {profile.rating_count > 0 && (
            <p className="text-sage-500 flex items-center gap-1 justify-center sm:justify-start mt-1">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {profile.rating.toFixed(1)} ({profile.rating_count} reviews)
            </p>
          )}
          {profile.bio && (
            <p className="mt-3 text-sage-600 max-w-lg">{profile.bio}</p>
          )}
          <p className="mt-2 text-sm text-sage-400">
            Member since {new Date(profile.created_at).getFullYear()}
          </p>
        </div>
      </div>

      <h2 className="font-serif text-2xl font-bold text-sage-800 mb-6">
        Listings by {profile.name}
      </h2>
      <BookGrid
        books={books ?? []}
        emptyMessage="No active listings."
      />
    </div>
  );
}
