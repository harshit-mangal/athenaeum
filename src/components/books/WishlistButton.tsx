'use client';

import { useState } from 'react';
import { Heart } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

interface WishlistButtonProps {
  bookId: string;
  initialWishlisted: boolean;
}

export default function WishlistButton({ bookId, initialWishlisted }: WishlistButtonProps) {
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function toggle() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.push('/auth/login');
      return;
    }

    if (wishlisted) {
      await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', user.id)
        .eq('book_id', bookId);
      setWishlisted(false);
    } else {
      await supabase
        .from('wishlists')
        .insert({ user_id: user.id, book_id: bookId });
      setWishlisted(true);
    }
    setLoading(false);
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`btn-secondary flex items-center gap-2 ${
        wishlisted ? 'bg-sage-50 border-sage-400' : ''
      }`}
      aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <Heart className={`h-4 w-4 ${wishlisted ? 'fill-sage-600 text-sage-600' : ''}`} />
      {wishlisted ? 'Saved' : 'Save'}
    </button>
  );
}
