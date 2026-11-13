import { createClient } from '@/lib/supabase/server';
import type { SupabaseClient, User as SupabaseAuthUser } from '@supabase/supabase-js';
import { UserProfile, AppRole } from '../types/user.types';
import { getUserProfileWithRoles } from '../services/role.service';
import { getUserAvatarUrl, getUserDisplayName } from '@/lib/utils';

export type AuthGuardFailureCode =
  | 'UNAUTHENTICATED'
  | 'ACCOUNT_SUSPENDED'
  | 'ACCOUNT_DEACTIVATED'
  | 'PROFILE_NOT_FOUND';

export type RequireUserResult =
  | {
      success: true;
      user: SupabaseAuthUser;
      profile: UserProfile;
      roles: AppRole[];
      supabase: SupabaseClient;
    }
  | {
      success: false;
      error: AuthGuardFailureCode;
      message: string;
    };

/**
 * Server-side guard that authenticates the user, checks account standing (active/suspended),
 * and resolves database roles securely.
 */
export async function requireUser(
  client?: SupabaseClient
): Promise<RequireUserResult> {
  const supabase = client ?? (await createClient());

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: 'UNAUTHENTICATED',
      message: 'You must be logged in to perform this action.',
    };
  }

  let profile = await getUserProfileWithRoles(supabase, user.id);

  // If user exists in auth.users but public.users profile row was delayed:
  if (!profile) {
    const { data: createdProfile } = await supabase
      .from('users')
      .insert({
        id: user.id,
        name: getUserDisplayName(user.user_metadata, user.email),
        email: user.email!,
        avatar_url: getUserAvatarUrl(user.user_metadata),
      })
      .select()
      .single();

    if (createdProfile) {
      profile = {
        ...createdProfile,
        status: createdProfile.status ?? 'active',
        last_seen_at: createdProfile.last_seen_at ?? null,
        roles: ['user'],
      };
    }
  }

  if (!profile) {
    return {
      success: false,
      error: 'PROFILE_NOT_FOUND',
      message: 'Unable to locate or initialize user profile.',
    };
  }

  // Account Status Check
  if (profile.status === 'suspended') {
    return {
      success: false,
      error: 'ACCOUNT_SUSPENDED',
      message: 'Your account has been suspended by a moderator. Action blocked.',
    };
  }

  if (profile.status === 'deactivated') {
    return {
      success: false,
      error: 'ACCOUNT_DEACTIVATED',
      message: 'This account has been deactivated.',
    };
  }

  return {
    success: true,
    user,
    profile,
    roles: profile.roles,
    supabase,
  };
}
