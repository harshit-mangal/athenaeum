import { Message as BaseMessage, Conversation as BaseConversation } from '@/lib/types';

export interface MessageWithReadReceipt extends BaseMessage {
  is_read?: boolean;
  read_at?: string | null;
  image_url?: string | null;
}

export interface ConversationWithMeta extends BaseConversation {
  unread_count?: number;
  last_message?: MessageWithReadReceipt | null;
}

export interface UserBlock {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

export interface TypingIndicatorPayload {
  conversation_id: string;
  user_id: string;
  user_name: string;
  is_typing: boolean;
}
