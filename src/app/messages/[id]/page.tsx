import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getBookCoverUrl } from '@/lib/utils';
import MessageThread from '@/components/messaging/MessageThread';

interface ConversationPageProps {
  params: { id: string };
}

export default async function ConversationPage({ params }: ConversationPageProps) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/auth/login');

  const { data: conversation } = await supabase
    .from('conversations')
    .select(`
      *,
      book:books (id, title, book_images (image_url, sort_order)),
      buyer:users!conversations_buyer_id_fkey (id, name),
      seller:users!conversations_seller_id_fkey (id, name)
    `)
    .eq('id', params.id)
    .single();

  if (!conversation) notFound();

  const isParticipant =
    conversation.buyer_id === user.id || conversation.seller_id === user.id;
  if (!isParticipant) redirect('/messages');

  const otherUser =
    conversation.buyer_id === user.id
      ? conversation.seller
      : conversation.buyer;

  const { data: messages } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', params.id)
    .order('created_at', { ascending: true });

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
      <div className="card overflow-hidden">
        <div className="flex items-center gap-3 p-4 border-b border-sage-200">
          <Link href="/messages" className="btn-ghost p-1">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          {conversation.book && (
            <div className="relative w-10 h-14 flex-shrink-0 rounded overflow-hidden bg-sage-100">
              <Image
                src={getBookCoverUrl(conversation.book.book_images)}
                alt=""
                fill
                className="object-cover"
                sizes="40px"
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sage-800 truncate">
              {conversation.book?.title}
            </p>
            <p className="text-sm text-sage-500">
              with {otherUser?.name}
            </p>
          </div>
        </div>
        <MessageThread
          conversationId={params.id}
          currentUserId={user.id}
          initialMessages={messages ?? []}
        />
      </div>
    </div>
  );
}
