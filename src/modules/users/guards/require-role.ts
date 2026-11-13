import type { SupabaseClient } from '@supabase/supabase-js';
import { AppRole } from '../types/user.types';
import { requireUser, RequireUserResult, AuthGuardFailureCode } from './require-user';
import { hasRole } from '../services/role.service';

export type RoleGuardFailureCode = AuthGuardFailureCode | 'FORBIDDEN';

export type RequireRoleResult =
  | (Extract<RequireUserResult, { success: true }>)
  | {
      success: false;
      error: RoleGuardFailureCode;
      message: string;
    };

/**
 * Server-side guard that verifies the authenticated user possesses the required role(s).
 * Admin role automatically satisfies all sub-roles.
 */
export async function requireRole(
  requiredRole: AppRole | AppRole[],
  client?: SupabaseClient
): Promise<RequireRoleResult> {
  const userCheck = await requireUser(client);

  if (!userCheck.success) {
    return userCheck;
  }

  const { roles } = userCheck;
  const rolesToCheck = Array.isArray(requiredRole) ? requiredRole : [requiredRole];

  const isAuthorized = rolesToCheck.some((role) => hasRole(roles, role));

  if (!isAuthorized) {
    return {
      success: false,
      error: 'FORBIDDEN',
      message: `Access denied. Requires one of the following roles: ${rolesToCheck.join(', ')}.`,
    };
  }

  return userCheck;
}
