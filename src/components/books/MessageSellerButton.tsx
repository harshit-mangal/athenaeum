'use client';

import { useRouter } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface MessageSellerButtonProps {
  bookId: string;
  sellerId: string;
}

export default function MessageSellerButton({ bookId, sellerId }: MessageSellerButtonProps) {
  const router = useRouter();
  const supabase = createClient();

  async function handleClick() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/auth/login');
      return;
    }

    if (user.id === sellerId) return;

    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('book_id', bookId)
      .eq('buyer_id', user.id)
      .single();

    if (existing) {
      router.push(`/messages/${existing.id}`);
      return;
    }

    const { data: conversation, error } = await supabase
      .from('conversations')
      .insert({
        book_id: bookId,
        buyer_id: user.id,
        seller_id: sellerId,
      })
      .select('id')
      .single();

    if (!error && conversation) {
      router.push(`/messages/${conversation.id}`);
    }
  }

  return (
    <button onClick={handleClick} className="btn-primary flex items-center gap-2">
      <MessageCircle className="h-4 w-4" />
      Message seller
    </button>
  );
}
