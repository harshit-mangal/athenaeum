import { formatRelativeTime } from '@/lib/utils';

export const PRESENCE_CHANNELS = {
  GLOBAL: 'athenaeum:presence:global',
  conversation: (convId: string) => `athenaeum:presence:conv:${convId}`,
} as const;

export interface PresencePayload {
  user_id: string;
  name?: string;
  online_at: string;
}

/**
 * Parses Supabase presenceState dictionary into a Set of online user IDs.
 */
export function extractOnlineUserIds(
  state: Record<string, PresencePayload[]>
): Set<string> {
  const ids = new Set<string>();
  for (const key of Object.keys(state)) {
    const presences = state[key];
    if (Array.isArray(presences) && presences.length > 0) {
      ids.add(key);
    }
  }
  return ids;
}

/**
 * Checks whether a given user is currently active in the presence channel.
 */
export function isUserPresent(
  onlineUserIds: Set<string>,
  targetUserId?: string | null
): boolean {
  if (!targetUserId) return false;
  return onlineUserIds.has(targetUserId);
}

/**
 * Formats user presence and last seen state into human-readable text.
 */
export function formatPresenceStatus(
  isOnline: boolean,
  lastSeenAt?: string | null
): { label: string; isOnline: boolean } {
  if (isOnline) {
    return { label: 'Online now', isOnline: true };
  }
  if (!lastSeenAt) {
    return { label: 'Offline', isOnline: false };
  }
  return {
    label: `Last seen ${formatRelativeTime(lastSeenAt)}`,
    isOnline: false,
  };
}
