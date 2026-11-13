import { createHash } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { UserActivityLog } from '../types/user.types';
import { Result, ok, fail } from '@/modules/common/result';

/**
 * Creates a one-way cryptographic SHA-256 hash of an IP address.
 * Preserves audit uniqueness while ensuring raw user IP addresses are never stored.
 */
export function hashIp(ip?: string | null): string | null {
  if (!ip || ip === 'unknown') return null;
  // Use first IP if behind proxies / load balancers
  const cleanIp = ip.split(',')[0].trim();
  return createHash('sha256').update(cleanIp).digest('hex').slice(0, 32);
}

export interface LogActivityParams {
  userId: string;
  action: string;
  ipHash?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Records a security audit or activity event into the database.
 * Gracefully degrades if Migration 001 is pending.
 */
export async function logActivity(
  supabase: SupabaseClient,
  params: LogActivityParams
): Promise<Result<string>> {
  try {
    // Attempt insert into user_activity_logs
    const { data, error } = await supabase
      .from('user_activity_logs')
      .insert({
        user_id: params.userId,
        action: params.action,
        ip_hash: params.ipHash ?? null,
        user_agent: params.userAgent ?? null,
        metadata: params.metadata ?? {},
      })
      .select('id')
      .single();

    if (error) {
      // If table doesn't exist yet (pre-migration), do not crash caller
      console.warn(`[ActivityService] Audit log skipped (${error.message})`);
      return ok('pending_migration');
    }

    return ok(data.id);
  } catch (err) {
    console.warn('[ActivityService] Log write failed:', err);
    return ok('pending_migration');
  }
}

/**
 * Retrieves the authenticated user's recent security and session activity.
 */
export async function getUserActivityLogs(
  supabase: SupabaseClient,
  userId: string,
  limit: number = 20
): Promise<Result<UserActivityLog[]>> {
  try {
    const { data, error } = await supabase
      .from('user_activity_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      // Fallback if table doesn't exist yet
      return ok([]);
    }

    return ok((data as UserActivityLog[]) ?? []);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to retrieve activity history');
  }
}

/**
 * Updates the user's last_seen_at timestamp in public.users.
 */
export async function updateLastSeen(
  supabase: SupabaseClient,
  userId: string
): Promise<Result<void>> {
  try {
    const { error } = await supabase
      .from('users')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', userId);

    if (error) {
      return fail(error.message);
    }
    return ok(undefined);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update heartbeat');
  }
}
