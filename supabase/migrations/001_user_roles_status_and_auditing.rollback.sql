-- Rollback for Migration 001 (Final): User Roles, Account Status, Immutable Auditing & Concurrency Controls
-- CAUTION: Run only if reverting Migration 001 Final.

BEGIN;

-- 1. Drop activity logs table and policies
DROP POLICY IF EXISTS "Users can view own activity logs" ON public.user_activity_logs;
DROP TABLE IF EXISTS public.user_activity_logs CASCADE;
DROP TYPE IF EXISTS public.audit_action_type CASCADE;
DROP TYPE IF EXISTS public.audit_event_source CASCADE;

-- 2. Drop user_roles table, policies, and functions
DROP POLICY IF EXISTS "Admins can delete user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can update user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can insert user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view own roles or staff can view all" ON public.user_roles;
DROP TABLE IF EXISTS public.user_roles CASCADE;

DROP FUNCTION IF EXISTS public.record_client_activity(public.audit_action_type, TEXT, TEXT, JSONB);
DROP FUNCTION IF EXISTS public.revoke_user_role(UUID, public.app_role);
DROP FUNCTION IF EXISTS public.assign_user_role(UUID, public.app_role);
DROP FUNCTION IF EXISTS public.touch_last_seen();
DROP FUNCTION IF EXISTS public.check_user_profile_update();
DROP FUNCTION IF EXISTS public.is_moderator_or_admin();
DROP FUNCTION IF EXISTS public.is_admin();
DROP FUNCTION IF EXISTS public.has_role(UUID, public.app_role);

-- 3. Restore original handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.users (id, name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'name',
      NEW.raw_user_meta_data->>'full_name',
      split_part(NEW.email, '@', 1)
    ),
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'avatar_url',
      NEW.raw_user_meta_data->>'picture'
    )
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 4. Drop trigger and columns on public.users
DROP TRIGGER IF EXISTS tr_protect_user_profile ON public.users;
DROP INDEX IF EXISTS idx_users_last_seen_at;
DROP INDEX IF EXISTS idx_users_status;

ALTER TABLE public.users
  DROP COLUMN IF EXISTS last_seen_at,
  DROP COLUMN IF EXISTS status;

-- 5. Drop custom enums
DROP TYPE IF EXISTS public.user_account_status CASCADE;
DROP TYPE IF EXISTS public.app_role CASCADE;

COMMIT;
