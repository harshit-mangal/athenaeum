import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ConversationList from '@/components/messaging/ConversationList';

export const metadata = {
  title: 'Messages — Athenaeum',
};

export default async function MessagesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/auth/login');

  const { data: conversations } = await supabase
    .from('conversations')
    .select(`
      *,
      book:books (id, title, book_images (image_url, sort_order)),
      buyer:users!conversations_buyer_id_fkey (id, name, avatar_url),
      seller:users!conversations_seller_id_fkey (id, name, avatar_url)
    `)
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <h1 className="font-serif text-3xl font-bold text-sage-800 mb-6">Messages</h1>
      <div className="card overflow-hidden">
        <ConversationList
          conversations={conversations ?? []}
          currentUserId={user.id}
        />
      </div>
    </div>
  );
}
