import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import DashboardTabs from '@/components/dashboard/DashboardTabs';

export const metadata = {
  title: 'Dashboard — Athenaeum',
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/auth/login');

  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  const { data: listings } = await supabase
    .from('books')
    .select(`*, book_images (id, image_url, sort_order)`)
    .eq('seller_id', user.id)
    .order('created_at', { ascending: false });

  const { count: conversationCount } = await supabase
    .from('conversations')
    .select('*', { count: 'exact', head: true })
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`);

  if (!profile) redirect('/auth/login');

  const activeListings = listings?.filter((b) => b.status === 'available') ?? [];
  const soldBooks = listings?.filter((b) => b.status === 'sold') ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-sage-800">
          Welcome, {profile.name}
        </h1>
        <p className="mt-1 text-sage-500">{profile.email}</p>
      </div>
      <DashboardTabs
        profile={profile}
        listings={activeListings}
        soldBooks={soldBooks}
        conversationCount={conversationCount ?? 0}
      />
    </div>
  );
}
