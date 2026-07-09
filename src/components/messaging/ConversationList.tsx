import Link from 'next/link';
import Image from 'next/image';
import { Conversation } from '@/lib/types';
import { formatRelativeTime, getBookCoverUrl } from '@/lib/utils';

interface ConversationListProps {
  conversations: Conversation[];
  currentUserId: string;
  activeId?: string;
}

export default function ConversationList({
  conversations,
  currentUserId,
  activeId,
}: ConversationListProps) {
  if (conversations.length === 0) {
    return (
      <div className="text-center py-12 text-sage-500">
        <p>No conversations yet.</p>
        <p className="text-sm mt-1">Message a seller from a book listing to get started.</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-sage-100">
      {conversations.map((conv) => {
        const otherUser =
          conv.buyer_id === currentUserId ? conv.seller : conv.buyer;
        const isActive = conv.id === activeId;

        return (
          <Link
            key={conv.id}
            href={`/messages/${conv.id}`}
            className={`flex items-center gap-3 p-4 hover:bg-sage-50 transition-colors ${
              isActive ? 'bg-sage-50 border-l-2 border-sage-600' : ''
            }`}
          >
            <div className="relative w-12 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-sage-100">
              {conv.book && (
                <Image
                  src={getBookCoverUrl(conv.book.book_images)}
                  alt={conv.book.title}
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sage-800 truncate">
                {conv.book?.title ?? 'Book'}
              </p>
              <p className="text-sm text-sage-500 truncate">
                {otherUser?.name ?? 'User'}
              </p>
            </div>
            <span className="text-xs text-sage-400 flex-shrink-0">
              {formatRelativeTime(conv.created_at)}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
