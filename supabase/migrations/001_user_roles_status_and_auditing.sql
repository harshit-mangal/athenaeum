-- Migration 001 (Final Production Freeze): User Roles, Account Status, Immutable Auditing & Concurrency Controls
-- Version: 001.FINAL (Additive, non-destructive, transaction-safe, idempotent)
-- Author: Athenaeum 2.0 Engineering Team

BEGIN;

-- ============================================================================
-- 1. EXTENSIONS & CUSTOM ENUMS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- App Roles: user (baseline mandatory), moderator, admin
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('user', 'moderator', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Account Standing: active, suspended, deactivated
DO $$ BEGIN
  CREATE TYPE public.user_account_status AS ENUM ('active', 'suspended', 'deactivated');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Audit Event Source: client vs system
DO $$ BEGIN
  CREATE TYPE public.audit_event_source AS ENUM ('client', 'system');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Restricted Audit Action Types
DO $$ BEGIN
  CREATE TYPE public.audit_action_type AS ENUM (
    'login_success',
    'login_failure',
    'logout',
    'password_reset_request',
    'password_updated',
    'profile_updated',
    'role_assigned',
    'role_revoked',
    'status_changed',
    'account_created'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- 2. ALTER public.users (ADDITIVE ONLY)
-- ============================================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS status public.user_account_status NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_users_status ON public.users(status);
CREATE INDEX IF NOT EXISTS idx_users_last_seen_at ON public.users(last_seen_at DESC);

-- ============================================================================
-- 3. DEDICATED user_roles TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'user',
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_user_role UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- ============================================================================
-- 4. IMMUTABLE user_activity_logs TABLE (Audit Trail Preserved on Account Deletion)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Preserves log history if auth account is deleted
  user_email TEXT, -- Preserves historical actor identity
  action public.audit_action_type NOT NULL,
  source public.audit_event_source NOT NULL DEFAULT 'system',
  ip_hash TEXT,
  user_agent TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON public.user_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.user_activity_logs(created_at DESC);

-- ============================================================================
-- 5. INTERNAL HELPER FUNCTIONS (RESTRICTED EXECUTION & SAFE SEARCH PATH)
-- ============================================================================

-- Internal role-check function: restricted from direct client execution
CREATE OR REPLACE FUNCTION public.has_role(check_user_id UUID, check_role public.app_role)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
BEGIN
  IF check_user_id IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = check_user_id AND role = check_role
  );
END;
$$;

-- Authenticated session checks (wraps has_role via SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
BEGIN
  RETURN public.has_role(auth.uid(), 'admin'::public.app_role);
END;
$$;

CREATE OR REPLACE FUNCTION public.is_moderator_or_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('admin'::public.app_role, 'moderator'::public.app_role)
  );
END;
$$;

-- ============================================================================
-- 6. CONTROLLED last_seen_at UPDATES
-- Sets transaction-local config to authorize timestamp touch inside trigger
-- ============================================================================

CREATE OR REPLACE FUNCTION public.touch_last_seen()
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Unauthenticated request';
  END IF;

  -- Set session flag local to this transaction
  PERFORM set_config('athenaeum.touch_last_seen', 'on', true);

  UPDATE public.users
  SET last_seen_at = v_now
  WHERE id = v_uid;

  RETURN v_now;
END;
$$;

-- ============================================================================
-- 7. USER PROFILE PROTECTION TRIGGER
-- Rules:
-- 1. Direct modification of last_seen_at is blocked (must use touch_last_seen)
-- 2. Ordinary users CANNOT alter status
-- 3. Moderators CANNOT alter status of Administrators
-- 4. Status changes record a trusted system audit event
-- ============================================================================

CREATE OR REPLACE FUNCTION public.check_user_profile_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_target_is_admin BOOLEAN;
  v_actor_is_admin BOOLEAN;
  v_actor_is_mod BOOLEAN;
BEGIN
  -- Rule 1: Validate last_seen_at touch
  IF OLD.last_seen_at IS DISTINCT FROM NEW.last_seen_at THEN
    IF current_setting('athenaeum.touch_last_seen', true) IS DISTINCT FROM 'on' AND v_actor_id IS NOT NULL THEN
      RAISE EXCEPTION 'Permission denied: Direct modification of last_seen_at is prohibited. Use touch_last_seen().';
    END IF;
  END IF;

  -- Rule 2: Validate status modification
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    -- If executed by service_role or backend migration (auth.uid() is null), permit and log
    IF v_actor_id IS NULL THEN
      INSERT INTO public.user_activity_logs (user_id, user_email, action, source, metadata)
      VALUES (
        OLD.id,
        OLD.email,
        'status_changed'::public.audit_action_type,
        'system'::public.audit_event_source,
        jsonb_build_object(
          'old_status', OLD.status,
          'new_status', NEW.status,
          'actor', 'service_role'
        )
      );
      RETURN NEW;
    END IF;

    v_actor_is_admin := public.has_role(v_actor_id, 'admin'::public.app_role);
    v_actor_is_mod := public.has_role(v_actor_id, 'moderator'::public.app_role);
    v_target_is_admin := public.has_role(OLD.id, 'admin'::public.app_role);

    -- Ordinary users cannot alter status
    IF NOT v_actor_is_admin AND NOT v_actor_is_mod THEN
      RAISE EXCEPTION 'Permission denied: Ordinary users cannot alter account status.';
    END IF;

    -- Moderators cannot suspend or modify administrators
    IF v_target_is_admin AND NOT v_actor_is_admin THEN
      RAISE EXCEPTION 'Permission denied: Moderators cannot modify administrator accounts.';
    END IF;

    -- Record trusted system audit log
    INSERT INTO public.user_activity_logs (user_id, user_email, action, source, metadata)
    VALUES (
      OLD.id,
      OLD.email,
      'status_changed'::public.audit_action_type,
      'system'::public.audit_event_source,
      jsonb_build_object(
        'old_status', OLD.status,
        'new_status', NEW.status,
        'actor_id', v_actor_id
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_prevent_user_status_escalation ON public.users;
DROP TRIGGER IF EXISTS tr_protect_user_profile ON public.users;

CREATE TRIGGER tr_protect_user_profile
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.check_user_profile_update();

-- ============================================================================
-- 8. CONCURRENCY-SAFE ROLE ASSIGNMENT & REVOCATION
-- Enforces:
-- 1. Only Admins can assign/revoke
-- 2. Baseline 'user' role can NEVER be revoked
-- 3. Concurrency-safe last-admin protection via FOR UPDATE row locking
-- 4. Records audit logs only when a genuine state change occurs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.assign_user_role(
  p_target_user_id UUID,
  p_role public.app_role
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_target_email TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Permission denied: Only administrators can assign roles.';
  END IF;

  -- Only record change if role is not already held
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_target_user_id AND role = p_role) THEN
    RETURN;
  END IF;

  SELECT email INTO v_target_email FROM public.users WHERE id = p_target_user_id;

  INSERT INTO public.user_roles (user_id, role, assigned_by)
  VALUES (p_target_user_id, p_role, v_actor_id)
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.user_activity_logs (user_id, user_email, action, source, metadata)
  VALUES (
    p_target_user_id,
    v_target_email,
    'role_assigned'::public.audit_action_type,
    'system'::public.audit_event_source,
    jsonb_build_object('role', p_role, 'assigned_by', v_actor_id)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_user_role(
  p_target_user_id UUID,
  p_role public.app_role
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_admin_count INTEGER;
  v_target_email TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Permission denied: Only administrators can revoke roles.';
  END IF;

  -- Rule 1: Baseline 'user' role is mandatory and cannot be revoked
  IF p_role = 'user'::public.app_role THEN
    RAISE EXCEPTION 'Permission denied: The baseline user role cannot be revoked.';
  END IF;

  -- Rule 2: If role is not held by user, exit cleanly (no redundant log)
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_target_user_id AND role = p_role) THEN
    RETURN;
  END IF;

  -- Rule 3: Concurrency-safe last-admin check with row-level transaction locking
  IF p_role = 'admin'::public.app_role THEN
    PERFORM 1 FROM public.user_roles
    WHERE role = 'admin'::public.app_role
    FOR UPDATE;

    SELECT COUNT(*) INTO v_admin_count
    FROM public.user_roles
    WHERE role = 'admin'::public.app_role;

    IF v_admin_count <= 1 AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = p_target_user_id AND role = 'admin'::public.app_role
    ) THEN
      RAISE EXCEPTION 'Concurrency check failed: Cannot revoke the last administrator.';
    END IF;
  END IF;

  SELECT email INTO v_target_email FROM public.users WHERE id = p_target_user_id;

  DELETE FROM public.user_roles
  WHERE user_id = p_target_user_id AND role = p_role;

  INSERT INTO public.user_activity_logs (user_id, user_email, action, source, metadata)
  VALUES (
    p_target_user_id,
    v_target_email,
    'role_revoked'::public.audit_action_type,
    'system'::public.audit_event_source,
    jsonb_build_object('role', p_role, 'revoked_by', v_actor_id)
  );
END;
$$;

-- ============================================================================
-- 9. CLIENT ACTIVITY REPORTING FUNCTION
-- Client can ONLY log benign user events. All system events are blocked.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.record_client_activity(
  p_action public.audit_action_type,
  p_ip_hash TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_log_id UUID;
  v_user_id UUID := auth.uid();
  v_user_email TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthenticated request';
  END IF;

  -- Whitelist strictly allowed client-reportable events
  IF p_action NOT IN ('login_success', 'logout', 'profile_updated') THEN
    RAISE EXCEPTION 'Permission denied: Action type % cannot be submitted from client.', p_action;
  END IF;

  SELECT email INTO v_user_email FROM public.users WHERE id = v_user_id;

  INSERT INTO public.user_activity_logs (user_id, user_email, action, source, ip_hash, user_agent, metadata)
  VALUES (v_user_id, v_user_email, p_action, 'client'::public.audit_event_source, p_ip_hash, p_user_agent, p_metadata)
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

-- ============================================================================
-- 10. PRESERVE & HARDEN handle_new_user() TRIGGER
-- Mandatory, atomic role assignment.
-- Preserves 100% of existing name, email, avatar metadata resolution.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Insert into public.users preserving all original name, avatar, and email logic
  INSERT INTO public.users (id, name, email, avatar_url, status, last_seen_at)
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
    ),
    'active'::public.user_account_status,
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(public.users.name, EXCLUDED.name);

  -- Mandatory, atomic baseline role assignment
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Record account registration
  INSERT INTO public.user_activity_logs (user_id, user_email, action, source, metadata)
  VALUES (
    NEW.id,
    NEW.email,
    'account_created'::public.audit_action_type,
    'system'::public.audit_event_source,
    jsonb_build_object('email', NEW.email)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 11. REFERENTIAL INTEGRITY BACKFILL (DIRECT FROM auth.users)
-- ============================================================================

INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'user'::public.app_role
FROM auth.users au
ON CONFLICT (user_id, role) DO NOTHING;

-- ============================================================================
-- 12. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own roles or staff can view all" ON public.user_roles;
CREATE POLICY "Users can view own roles or staff can view all"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.is_moderator_or_admin());

DROP POLICY IF EXISTS "Admins can insert user roles" ON public.user_roles;
CREATE POLICY "Admins can insert user roles"
  ON public.user_roles FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update user roles" ON public.user_roles;
CREATE POLICY "Admins can update user roles"
  ON public.user_roles FOR UPDATE
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete user roles" ON public.user_roles;
CREATE POLICY "Admins can delete user roles"
  ON public.user_roles FOR DELETE
  USING (public.is_admin());

ALTER TABLE public.user_activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own activity logs" ON public.user_activity_logs;
CREATE POLICY "Users can view own activity logs"
  ON public.user_activity_logs FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Immutable audit log: NO UPDATE OR DELETE policies for users or admins.

-- ============================================================================
-- 13. EXPLICIT PRIVILEGE REVOCATION & LEAST-PRIVILEGE GRANTS
-- Revoke all existing privileges from PUBLIC, anon, and authenticated first!
-- ============================================================================

-- Table revocations
REVOKE ALL ON TABLE public.user_roles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.user_activity_logs FROM PUBLIC, anon, authenticated;

-- Minimum required grants
GRANT SELECT ON TABLE public.user_roles TO authenticated;
GRANT SELECT ON TABLE public.user_activity_logs TO authenticated;

-- Grants to service_role for backend maintenance
GRANT ALL ON TABLE public.user_roles TO service_role;
GRANT ALL ON TABLE public.user_activity_logs TO service_role;

-- Function revocations
REVOKE ALL ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_moderator_or_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.touch_last_seen() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_client_activity(public.audit_action_type, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.assign_user_role(UUID, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.revoke_user_role(UUID, public.app_role) FROM PUBLIC, anon, authenticated;

-- Minimum required function grants
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_moderator_or_admin() TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.touch_last_seen() TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_client_activity(public.audit_action_type, TEXT, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_user_role(UUID, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_user_role(UUID, public.app_role) TO authenticated;

COMMIT;
