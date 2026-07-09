/**
 * Athenaeum Seed Script
 *
 * Prerequisites:
 * 1. Run supabase/schema.sql in your Supabase SQL Editor
 * 2. Set SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL in .env.local
 *
 * Usage: npm run seed
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { resolve } from 'path';

function loadEnv() {
  try {
    const envPath = resolve(process.cwd(), '.env.local');
    const content = readFileSync(envPath, 'utf-8');
    content.split('\n').forEach((line) => {
      const [key, ...vals] = line.split('=');
      if (key && vals.length) {
        process.env[key.trim()] = vals.join('=').trim();
      }
    });
  } catch {
    console.warn('No .env.local found — using existing environment variables');
  }
}

loadEnv();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_USERS = [
  { email: 'alice@athenaeum.demo', password: 'demo123456', name: 'Alice Chen', location: 'Portland, OR', bio: 'Avid fiction reader and weekend seller.' },
  { email: 'bob@athenaeum.demo', password: 'demo123456', name: 'Bob Martinez', location: 'Austin, TX', bio: 'Collecting and selling academic texts.' },
  { email: 'carol@athenaeum.demo', password: 'demo123456', name: 'Carol Williams', location: 'Brooklyn, NY', bio: 'Poetry enthusiast and children\'s book lover.' },
];

const BOOK_IMAGES = [
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1589998059171-988d887df646?w=400&h=600&fit=crop',
];

const SAMPLE_BOOKS = [
  { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', isbn: '9780743273565', category: 'Fiction', condition: 'Good', price: 8.99, description: 'Classic American novel in good condition. Some yellowing on pages.' },
  { title: 'Sapiens', author: 'Yuval Noah Harari', isbn: '9780062316097', category: 'Non-fiction', condition: 'Like New', price: 14.50, description: 'Barely read, no markings. Fascinating history of humankind.' },
  { title: 'Atomic Habits', author: 'James Clear', isbn: '9780735211292', category: 'Self-help', condition: 'Good', price: 11.00, description: 'Practical guide to building good habits. Light shelf wear.' },
  { title: 'Where the Wild Things Are', author: 'Maurice Sendak', isbn: '9780064431781', category: 'Children', condition: 'Fair', price: 5.99, description: 'Beloved children\'s classic. Cover has some wear but pages intact.' },
  { title: 'Introduction to Algorithms', author: 'Cormen, Leiserson, Rivest', isbn: '9780262033848', category: 'Academic', condition: 'Good', price: 45.00, description: 'Third edition. Some highlighting in first few chapters.' },
  { title: 'The Sun and Her Flowers', author: 'Rupi Kaur', isbn: '9781501175271', category: 'Poetry', condition: 'Like New', price: 9.50, description: 'Beautiful poetry collection. Read once, like new condition.' },
  { title: '1984', author: 'George Orwell', isbn: '9780451524935', category: 'Fiction', condition: 'Good', price: 7.50, description: 'Dystopian classic. Vintage paperback edition.' },
  { title: 'Educated', author: 'Tara Westover', isbn: '9780399590504', category: 'Non-fiction', condition: 'Like New', price: 12.00, description: 'Memoir about education and family. Excellent condition.' },
  { title: 'The Power of Now', author: 'Eckhart Tolle', isbn: '9781577314806', category: 'Self-help', condition: 'Good', price: 8.00, description: 'Spiritual guide to enlightenment. Minor cover crease.' },
  { title: 'Charlotte\'s Web', author: 'E.B. White', isbn: '9780064400558', category: 'Children', condition: 'Good', price: 6.50, description: 'Heartwarming children\'s tale. Well-loved but complete.' },
  { title: 'Calculus: Early Transcendentals', author: 'James Stewart', isbn: '9781285741550', category: 'Academic', condition: 'Fair', price: 35.00, description: 'Seventh edition. Heavy use, all pages present.' },
  { title: 'Milk and Honey', author: 'Rupi Kaur', isbn: '9781449474256', category: 'Poetry', condition: 'Good', price: 8.50, description: 'Debut poetry collection. Clean copy.' },
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', isbn: '9780061120084', category: 'Fiction', condition: 'Good', price: 9.00, description: 'American literary classic. Paperback, good condition.' },
  { title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', isbn: '9780374533557', category: 'Non-fiction', condition: 'Like New', price: 13.00, description: 'Nobel laureate on decision making. Barely used.' },
  { title: 'The 7 Habits of Highly Effective People', author: 'Stephen Covey', isbn: '9781982137274', category: 'Self-help', condition: 'Good', price: 10.00, description: 'Timeless self-improvement classic.' },
  { title: 'The Very Hungry Caterpillar', author: 'Eric Carle', isbn: '9780399226908', category: 'Children', condition: 'Like New', price: 7.00, description: 'Board book edition. Perfect for toddlers.' },
  { title: 'Campbell Biology', author: 'Lisa Urry', isbn: '9780134093413', category: 'Academic', condition: 'Good', price: 55.00, description: 'Eleventh edition. Essential biology textbook.' },
  { title: 'The Odyssey', author: 'Homer', isbn: '9780140268867', category: 'Poetry', condition: 'Fair', price: 6.00, description: 'Fagles translation. Epic poetry at its finest.' },
  { title: 'Pride and Prejudice', author: 'Jane Austen', isbn: '9780141439518', category: 'Fiction', condition: 'Like New', price: 8.50, description: 'Penguin Classics edition. Unread gift copy.' },
  { title: 'Becoming', author: 'Michelle Obama', isbn: '9781524763138', category: 'Non-fiction', condition: 'Good', price: 11.50, description: 'Inspiring memoir. Hardcover with dust jacket.' },
];

async function seed() {
  console.log('🌱 Seeding Athenaeum database...\n');

  const userIds: string[] = [];

  for (const demoUser of DEMO_USERS) {
    const { data: existing } = await supabase.auth.admin.listUsers();
    const found = existing?.users?.find((u) => u.email === demoUser.email);

    if (found) {
      console.log(`  User ${demoUser.email} already exists`);
      userIds.push(found.id);
      await supabase.from('users').upsert({
        id: found.id,
        name: demoUser.name,
        email: demoUser.email,
        location: demoUser.location,
        bio: demoUser.bio,
        rating: 4.5 + Math.random() * 0.5,
        rating_count: Math.floor(Math.random() * 20) + 1,
      });
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email: demoUser.email,
        password: demoUser.password,
        email_confirm: true,
        user_metadata: { name: demoUser.name },
      });
      if (error) {
        console.error(`  Failed to create ${demoUser.email}:`, error.message);
        continue;
      }
      userIds.push(data.user.id);
      await supabase.from('users').upsert({
        id: data.user.id,
        name: demoUser.name,
        email: demoUser.email,
        location: demoUser.location,
        bio: demoUser.bio,
        rating: 4.5 + Math.random() * 0.5,
        rating_count: Math.floor(Math.random() * 20) + 1,
      });
      console.log(`  Created user: ${demoUser.name}`);
    }
  }

  if (userIds.length === 0) {
    console.error('No users created. Aborting.');
    process.exit(1);
  }

  const { count } = await supabase.from('books').select('*', { count: 'exact', head: true });
  if (count && count >= 20) {
    console.log(`\n  ${count} books already exist. Skipping book seed.`);
    console.log('\n✅ Seed complete!');
    return;
  }

  console.log('\n  Seeding books...');
  for (let i = 0; i < SAMPLE_BOOKS.length; i++) {
    const book = SAMPLE_BOOKS[i];
    const sellerId = userIds[i % userIds.length];

    const { data: inserted, error } = await supabase
      .from('books')
      .insert({
        seller_id: sellerId,
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        category: book.category,
        condition: book.condition,
        price: book.price,
        description: book.description,
        status: 'available',
      })
      .select('id')
      .single();

    if (error) {
      console.error(`  Failed to insert "${book.title}":`, error.message);
      continue;
    }

    await supabase.from('book_images').insert({
      book_id: inserted.id,
      image_url: BOOK_IMAGES[i % BOOK_IMAGES.length],
      sort_order: 0,
    });

    console.log(`  ✓ ${book.title}`);
  }

  console.log('\n✅ Seed complete!');
  console.log('\nDemo accounts (password: demo123456):');
  DEMO_USERS.forEach((u) => console.log(`  ${u.email}`));
}

seed().catch(console.error);
