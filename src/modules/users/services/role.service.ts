import type { SupabaseClient } from '@supabase/supabase-js';
import { AppRole, UserProfile } from '../types/user.types';
import { Result, ok, fail } from '@/modules/common/result';

/**
 * Role Service (Athenaeum 2.0)
 * Resolves roles from the database server-side, never trusting client-supplied claims.
 */

export async function getUserRoles(
  supabase: SupabaseClient,
  userId: string
): Promise<AppRole[]> {
  try {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);

    if (error || !data || data.length === 0) {
      // Fallback for pre-migration state: default role is 'user'
      return ['user'];
    }

    return data.map((r: { role: string }) => r.role as AppRole);
  } catch {
    return ['user'];
  }
}

export async function getUserProfileWithRoles(
  supabase: SupabaseClient,
  userId: string
): Promise<UserProfile | null> {
  try {
    const { data: profile, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      return null;
    }

    const roles = await getUserRoles(supabase, userId);

    return {
      ...profile,
      status: profile.status ?? 'active',
      last_seen_at: profile.last_seen_at ?? null,
      roles,
    };
  } catch {
    return null;
  }
}

export function hasRole(userRoles: AppRole[], requiredRole: AppRole): boolean {
  if (userRoles.includes('admin')) return true; // Admins satisfy all role requirements
  return userRoles.includes(requiredRole);
}

export function isAdmin(userRoles: AppRole[]): boolean {
  return userRoles.includes('admin');
}

export function isModeratorOrAdmin(userRoles: AppRole[]): boolean {
  return userRoles.includes('admin') || userRoles.includes('moderator');
}

export async function assignRole(
  adminClient: SupabaseClient,
  targetUserId: string,
  role: AppRole
): Promise<Result<void>> {
  try {
    const { error } = await adminClient
      .from('user_roles')
      .insert({ user_id: targetUserId, role });

    if (error) {
      return fail(error.message);
    }
    return ok(undefined);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to assign role');
  }
}

export async function revokeRole(
  adminClient: SupabaseClient,
  targetUserId: string,
  role: AppRole
): Promise<Result<void>> {
  try {
    const { error } = await adminClient
      .from('user_roles')
      .delete()
      .eq('user_id', targetUserId)
      .eq('role', role);

    if (error) {
      return fail(error.message);
    }
    return ok(undefined);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to revoke role');
  }
}
