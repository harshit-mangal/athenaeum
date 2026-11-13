import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import DashboardTabs from '@/components/dashboard/DashboardTabs';
import { getUserAvatarUrl, getUserDisplayName } from '@/lib/utils';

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

  let resolvedProfile = profile;

  if (!resolvedProfile) {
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

    resolvedProfile = createdProfile;
  }

  const { data: listings } = await supabase
    .from('books')
    .select(`*, book_images (id, image_url, sort_order)`)
    .eq('seller_id', user.id)
    .order('created_at', { ascending: false });

  const { count: conversationCount } = await supabase
    .from('conversations')
    .select('*', { count: 'exact', head: true })
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`);

  if (!resolvedProfile) redirect('/auth/login');

  const activeListings = listings?.filter((b) => b.status === 'available') ?? [];
  const soldBooks = listings?.filter((b) => b.status === 'sold') ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-sage-800">
          Welcome, {resolvedProfile.name}
        </h1>
        <p className="mt-1 text-sage-500">{resolvedProfile.email}</p>
      </div>
      <DashboardTabs
        profile={resolvedProfile}
        listings={activeListings}
        soldBooks={soldBooks}
        conversationCount={conversationCount ?? 0}
      />
    </div>
  );
}
