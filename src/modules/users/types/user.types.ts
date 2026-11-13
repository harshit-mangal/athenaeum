import { User as BaseUser } from '@/lib/types';

export type AppRole = 'user' | 'moderator' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'deactivated';

export interface UserRoleRecord {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface UserProfile extends BaseUser {
  status: AccountStatus;
  last_seen_at: string | null;
  roles: AppRole[];
}

export interface UserActivityLog {
  id: string;
  user_id: string;
  action: string;
  ip_hash: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface PresenceUser {
  user_id: string;
  name?: string;
  online_at: string;
}

export type PresenceState = Record<string, PresenceUser[]>;
