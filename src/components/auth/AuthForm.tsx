'use client';

import { useState, FormEvent, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { getSupabaseConfigError } from '@/lib/supabase/config';
import type { SupabaseClient } from '@supabase/supabase-js';

interface AuthFormProps {
  mode: 'login' | 'signup';
}

export default function AuthForm({ mode }: AuthFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const configError = getSupabaseConfigError();
  const router = useRouter();

  useEffect(() => {
    setSupabase(createClient());
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
          },
        });
        if (error) throw error;

        if (!data.session) {
          setSuccess(
            'Account created. Check your email and click the confirmation link, then come back to log in.'
          );
          return;
        }

        router.push('/dashboard');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong';
      if (message.toLowerCase().includes('failed to fetch')) {
        setError(
          'Cannot reach Supabase. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, then restart the dev server.'
        );
      } else if (message.toLowerCase().includes('email not confirmed')) {
        setError(
          'Please confirm your email first. Check your inbox for the confirmation link, then try logging in again.'
        );
      } else if (message.toLowerCase().includes('invalid login credentials')) {
        setError(
          'Invalid email or password. If you just signed up, confirm your email first. Otherwise use Sign up to create an account.'
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-8 max-w-md w-full">
      <h1 className="font-serif text-3xl font-bold text-sage-800 text-center mb-2">
        {mode === 'login' ? 'Welcome back' : 'Join Athenaeum'}
      </h1>
      <p className="text-sage-500 text-center mb-8">
        {mode === 'login'
          ? 'Log in to your account'
          : 'Create an account to buy and sell books'}
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {configError && (
          <p className="text-amber-800 text-sm bg-amber-50 border border-amber-200 p-3 rounded-lg">
            {configError}
          </p>
        )}
        {mode === 'signup' && (
          <div>
            <label htmlFor="name" className="label">Name</label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
              placeholder="Your name"
            />
          </div>
        )}
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
            placeholder="At least 6 characters"
          />
        </div>

        {error && (
          <p className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">{error}</p>
        )}

        {success && (
          <p className="text-green-700 text-sm bg-green-50 border border-green-200 p-3 rounded-lg">{success}</p>
        )}

        <button type="submit" disabled={loading || !!configError} className="btn-primary w-full py-3">
          {loading ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-sage-500">
        {mode === 'login' ? (
          <>
            Don&apos;t have an account?{' '}
            <Link href="/auth/signup" className="text-sage-700 font-medium hover:underline">
              Sign up
            </Link>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <Link href="/auth/login" className="text-sage-700 font-medium hover:underline">
              Log in
            </Link>
          </>
        )}
      </p>

      {mode === 'login' && (
        <div className="mt-6 p-4 bg-sage-50 rounded-xl border border-sage-100 text-sm text-sage-600">
          <p className="font-medium text-sage-700 mb-1">Demo account</p>
          <p>Email: <span className="font-mono">alice@athenaeum.demo</span></p>
          <p>Password: <span className="font-mono">demo123456</span></p>
        </div>
      )}
    </div>
  );
}
