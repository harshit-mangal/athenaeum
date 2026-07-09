'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface MarkSoldButtonProps {
  bookId: string;
}

export default function MarkSoldButton({ bookId }: MarkSoldButtonProps) {
  const [loading, setLoading] = useState(false);
  const [sold, setSold] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleMarkSold() {
    if (!confirm('Mark this book as sold?')) return;
    setLoading(true);

    const { error } = await supabase
      .from('books')
      .update({ status: 'sold' })
      .eq('id', bookId);

    if (!error) {
      setSold(true);
      router.refresh();
    }
    setLoading(false);
  }

  if (sold) {
    return (
      <span className="inline-flex items-center gap-1 text-sm text-sage-600 bg-sage-50 px-3 py-1 rounded-full">
        <Check className="h-3 w-3" />
        Sold
      </span>
    );
  }

  return (
    <button
      onClick={handleMarkSold}
      disabled={loading}
      className="text-sm text-sage-600 hover:text-sage-800 border border-sage-300 px-3 py-1 rounded-full hover:bg-sage-50 transition-colors"
    >
      {loading ? 'Updating...' : 'Mark as sold'}
    </button>
  );
}
