'use server';

import { headers } from 'next/headers';
import { requireUser } from '../guards/require-user';
import { updateLastSeen, logActivity, getUserActivityLogs, hashIp } from '../services/activity.service';
import { Result, ok, fail } from '@/modules/common/result';
import { UserActivityLog } from '../types/user.types';

/**
 * Server Action: Records user online heartbeat and updates last_seen_at.
 */
export async function recordHeartbeatAction(): Promise<Result<{ lastSeen: string }>> {
  const auth = await requireUser();
  if (!auth.success) {
    return fail(auth.message);
  }

  const now = new Date().toISOString();
  await updateLastSeen(auth.supabase, auth.user.id);
  return ok({ lastSeen: now });
}

/**
 * Server Action: Retrieves session audit history for the authenticated user.
 */
export async function getUserActivityHistoryAction(
  limit: number = 15
): Promise<Result<UserActivityLog[]>> {
  const auth = await requireUser();
  if (!auth.success) {
    return fail(auth.message);
  }

  return getUserActivityLogs(auth.supabase, auth.user.id, limit);
}

/**
 * Server Action: Records security-relevant events (e.g. login, profile change, password update).
 */
export async function recordSecurityEventAction(
  action: string,
  metadata?: Record<string, unknown>
): Promise<Result<void>> {
  const auth = await requireUser();
  if (!auth.success) {
    return fail(auth.message);
  }

  const headerList = await headers();
  const rawIp = headerList.get('x-forwarded-for') ?? headerList.get('x-real-ip');
  const userAgent = headerList.get('user-agent');
  const ipHash = hashIp(rawIp);

  await logActivity(auth.supabase, {
    userId: auth.user.id,
    action,
    ipHash,
    userAgent,
    metadata,
  });

  return ok(undefined);
}
