export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

  if (!url || !key) return false;
  if (url.includes('placeholder') || url.includes('your_supabase')) return false;
  if (key.includes('placeholder') || key.includes('your_supabase')) return false;
  if (!url.startsWith('https://') || !url.includes('.supabase.co')) return false;

  return true;
}

export function getSupabaseConfigError(): string | null {
  if (isSupabaseConfigured()) return null;

  return 'Supabase is not configured. Add your real project URL and anon key to .env.local, then restart the dev server.';
}
