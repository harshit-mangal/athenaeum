import type { SupabaseClient } from '@supabase/supabase-js';
import { AppNotification, CreateNotificationParams } from '../types';
import { Result, ok, fail } from '@/modules/common/result';

/**
 * Creates an in-app notification for a user.
 */
export async function createNotification(
  supabase: SupabaseClient,
  params: CreateNotificationParams
): Promise<Result<string>> {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        recipient_id: params.recipientId,
        actor_id: params.actorId ?? null,
        type: params.type,
        title: params.title,
        body: params.body,
        data: params.data ?? {},
      })
      .select('id')
      .single();

    if (error) {
      console.warn(`[NotificationService] Insert skipped (${error.message})`);
      return ok('pending_migration');
    }

    return ok(data.id);
  } catch (err) {
    console.warn('[NotificationService] Failed to create notification:', err);
    return ok('pending_migration');
  }
}

/**
 * Retrieves notifications for the recipient, sorted newest first.
 */
export async function getUserNotifications(
  supabase: SupabaseClient,
  recipientId: string,
  limit: number = 30
): Promise<Result<AppNotification[]>> {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('recipient_id', recipientId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      return ok([]);
    }

    return ok((data as AppNotification[]) ?? []);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to retrieve notifications');
  }
}

/**
 * Returns the total unread notification count for badge counters.
 */
export async function getUnreadNotificationCount(
  supabase: SupabaseClient,
  recipientId: string
): Promise<number> {
  try {
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('recipient_id', recipientId)
      .eq('is_read', false);

    if (error || count === null) return 0;
    return count;
  } catch {
    return 0;
  }
}

/**
 * Marks a single notification as read.
 */
export async function markNotificationAsRead(
  supabase: SupabaseClient,
  notificationId: string,
  recipientId: string
): Promise<Result<void>> {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', notificationId)
      .eq('recipient_id', recipientId);

    if (error) {
      return fail(error.message);
    }
    return ok(undefined);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to mark notification as read');
  }
}

/**
 * Marks all notifications as read for a user.
 */
export async function markAllNotificationsAsRead(
  supabase: SupabaseClient,
  recipientId: string
): Promise<Result<void>> {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('recipient_id', recipientId)
      .eq('is_read', false);

    if (error) {
      return fail(error.message);
    }
    return ok(undefined);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to mark all notifications as read');
  }
}
