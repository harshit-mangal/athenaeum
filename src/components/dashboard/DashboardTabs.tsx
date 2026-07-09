'use client';

import { useState } from 'react';
import Link from 'next/link';
import { User, Book } from '@/lib/types';
import ProfileEditor from '@/components/dashboard/ProfileEditor';
import ListingRow from '@/components/dashboard/ListingRow';

interface DashboardTabsProps {
  profile: User;
  listings: Book[];
  soldBooks: Book[];
  conversationCount: number;
}

const TABS = ['Profile', 'My listings', 'Sold', 'Messages'] as const;

export default function DashboardTabs({
  profile,
  listings,
  soldBooks,
  conversationCount,
}: DashboardTabsProps) {
  const [activeTab, setActiveTab] = useState<string>('Profile');

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto border-b border-sage-200 mb-8">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-sage-600 text-sage-700'
                : 'border-transparent text-sage-400 hover:text-sage-600'
            }`}
          >
            {tab}
            {tab === 'Messages' && conversationCount > 0 && (
              <span className="ml-1.5 bg-sage-600 text-white text-xs px-1.5 py-0.5 rounded-full">
                {conversationCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === 'Profile' && <ProfileEditor profile={profile} />}

      {activeTab === 'My listings' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-bold text-sage-800">Active listings</h2>
            <Link href="/sell" className="btn-primary text-sm">+ New listing</Link>
          </div>
          <ListingRow books={listings.filter((b) => b.status === 'available')} />
        </div>
      )}

      {activeTab === 'Sold' && (
        <div>
          <h2 className="font-serif text-xl font-bold text-sage-800 mb-4">Sold books</h2>
          <ListingRow books={soldBooks} />
        </div>
      )}

      {activeTab === 'Messages' && (
        <div className="text-center py-8">
          <p className="text-sage-500 mb-4">
            {conversationCount > 0
              ? `You have ${conversationCount} conversation${conversationCount > 1 ? 's' : ''}`
              : 'No messages yet'}
          </p>
          <Link href="/messages" className="btn-primary">
            Go to messages
          </Link>
        </div>
      )}
    </div>
  );
}
