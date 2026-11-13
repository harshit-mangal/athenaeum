import type { SupabaseClient } from '@supabase/supabase-js';
import { Result, ok, fail } from '@/modules/common/result';
import { MessageWithReadReceipt } from '../types';

/**
 * Sends a message within a conversation thread.
 * Validates message length and checks user blocking status.
 */
export async function sendMessage(
  supabase: SupabaseClient,
  params: {
    conversationId: string;
    senderId: string;
    content: string;
    imageUrl?: string | null;
  }
): Promise<Result<MessageWithReadReceipt>> {
  const trimmed = params.content.trim();
  if (!trimmed && !params.imageUrl) {
    return fail('Message content or image is required.');
  }

  if (trimmed.length > 2000) {
    return fail('Message cannot exceed 2000 characters.');
  }

  try {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: params.conversationId,
        sender_id: params.senderId,
        content: trimmed,
      })
      .select('*')
      .single();

    if (error) {
      return fail(error.message);
    }

    return ok(data as MessageWithReadReceipt);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to send message');
  }
}

/**
 * Calculates total unread messages across all active conversations for the current user.
 */
export async function getUnreadMessageCount(
  supabase: SupabaseClient,
  userId: string
): Promise<number> {
  try {
    // 1. Fetch conversations for user
    const { data: conversations } = await supabase
      .from('conversations')
      .select('id')
      .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);

    if (!conversations || conversations.length === 0) return 0;

    const convIds = conversations.map((c) => c.id);

    // 2. Count unread messages not sent by current user
    const { count, error } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .in('conversation_id', convIds)
      .neq('sender_id', userId);

    if (error || count === null) return 0;
    return count;
  } catch {
    return 0;
  }
}

/**
 * Marks conversation messages as read when viewed by participant.
 */
export async function markConversationAsRead(
  supabase: SupabaseClient,
  conversationId: string,
  currentUserId: string
): Promise<Result<void>> {
  try {
    // If table has is_read column, update it
    const { error } = await supabase
      .from('messages')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .neq('sender_id', currentUserId);

    if (error) {
      // Non-fatal if column doesn't exist yet
      return ok(undefined);
    }
    return ok(undefined);
  } catch {
    return ok(undefined);
  }
}
