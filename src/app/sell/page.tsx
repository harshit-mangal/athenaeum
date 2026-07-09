import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import SellBookForm from '@/components/sell/SellBookForm';

export const metadata = {
  title: 'Sell a Book — Athenaeum',
};

export default async function SellPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/auth/login');

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="text-center mb-10">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-sage-800">
          Sell a book
        </h1>
        <p className="mt-2 text-sage-500">
          List your pre-loved book in just a few steps
        </p>
      </div>
      <SellBookForm />
    </div>
  );
}
