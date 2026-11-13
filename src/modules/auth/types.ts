import { User as SupabaseUser, Session as SupabaseSession } from '@supabase/supabase-js';

export interface AuthSession {
  user: SupabaseUser | null;
  session: SupabaseSession | null;
}

export type { LoginInput, SignupInput, ResetPasswordRequestInput, UpdatePasswordInput } from './schemas';
