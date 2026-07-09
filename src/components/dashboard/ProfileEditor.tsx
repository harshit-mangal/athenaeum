'use client';

import { useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { User } from '@/lib/types';

interface ProfileEditorProps {
  profile: User;
}

export default function ProfileEditor({ profile }: ProfileEditorProps) {
  const [name, setName] = useState(profile.name);
  const [location, setLocation] = useState(profile.location ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase
      .from('users')
      .update({ name, location: location || null, bio: bio || null })
      .eq('id', profile.id);

    if (!error) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 space-y-4">
      <h2 className="font-serif text-xl font-bold text-sage-800">Edit profile</h2>
      <div>
        <label className="label">Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} className="input-field" required />
      </div>
      <div>
        <label className="label">Location</label>
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="input-field"
          placeholder="City, State"
        />
      </div>
      <div>
        <label className="label">Bio</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="input-field min-h-[80px] resize-y"
          placeholder="Tell others about yourself"
        />
      </div>
      <button type="submit" disabled={loading} className="btn-primary">
        {loading ? 'Saving...' : saved ? 'Saved!' : 'Save changes'}
      </button>
    </form>
  );
}
