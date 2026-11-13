'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { PRESENCE_CHANNELS, extractOnlineUserIds, PresencePayload } from '../services/presence.service';
import { recordHeartbeatAction } from '../actions/activity.actions';

interface UsePresenceOptions {
  currentUserId?: string | null;
  channelName?: string;
  heartbeatIntervalMs?: number; // default: 5 minutes
}

/**
 * Custom hook to track and observe user online presence using Supabase Realtime Presence.
 * Does not rely on a permanent database boolean. Automatically tracks active status and
 * disconnects on unmount or tab close.
 */
export function usePresence({
  currentUserId,
  channelName = PRESENCE_CHANNELS.GLOBAL,
  heartbeatIntervalMs = 5 * 60 * 1000,
}: UsePresenceOptions = {}) {
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [connected, setConnected] = useState(false);
  const supabaseRef = useRef(createClient());

  const isOnline = useCallback(
    (userId?: string | null) => {
      if (!userId) return false;
      return onlineUserIds.has(userId);
    },
    [onlineUserIds]
  );

  useEffect(() => {
    if (!currentUserId) return;

    const supabase = supabaseRef.current;
    const channel = supabase.channel(channelName, {
      config: {
        presence: {
          key: currentUserId,
        },
      },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresencePayload>();
        setOnlineUserIds(extractOnlineUserIds(state));
      })
      .on('presence', { event: 'join' }, ({ key }) => {
        setOnlineUserIds((prev) => {
          const next = new Set(prev);
          next.add(key);
          return next;
        });
      })
      .on('presence', { event: 'leave' }, ({ key }) => {
        setOnlineUserIds((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          setConnected(true);
          await channel.track({
            user_id: currentUserId,
            online_at: new Date().toISOString(),
          });
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          setConnected(false);
        }
      });

    // Background heartbeat to refresh last_seen_at timestamp in database
    const heartbeatTimer = setInterval(() => {
      recordHeartbeatAction().catch(() => {});
    }, heartbeatIntervalMs);

    // Initial heartbeat on mount
    recordHeartbeatAction().catch(() => {});

    return () => {
      clearInterval(heartbeatTimer);
      channel.untrack().finally(() => {
        supabase.removeChannel(channel);
      });
      setConnected(false);
    };
  }, [currentUserId, channelName, heartbeatIntervalMs]);

  return {
    isOnline,
    onlineUserIds,
    connected,
  };
}
