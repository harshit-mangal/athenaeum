# Athenaeum

A full-stack secondhand book marketplace built with Next.js 14, TypeScript, Tailwind CSS, and Supabase.

## Features

- **Authentication** — Email/password sign up and login via Supabase Auth
- **User profiles** — Name, avatar, location, bio, and ratings
- **Book listings** — Title, author, ISBN, condition, price, category, photos (up to 4), description
- **Browse & search** — Filter by category, price, condition, location; sort by newest/price
- **Book detail** — Photos, description, seller info, message seller button
- **Sell a book** — Multi-step form with image upload to Supabase Storage
- **Wishlist** — Save books for later
- **Messaging** — In-app chat between buyers and sellers (Supabase Realtime)
- **Dashboard** — My listings, sold books, profile editor, messages
- **Mark as sold** — Sellers can mark listings as sold

## Tech Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Supabase (Postgres, Auth, Storage, Realtime)
- Deploy target: Vercel

## Getting Started

### 1. Clone and install

```bash
npm install
```

### 2. Set up Supabase

1. Create a free project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `supabase/schema.sql`
3. Go to **Settings → API** and copy your project URL and keys

### 3. Configure environment variables

Copy the example file and fill in your Supabase credentials:

```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 4. Seed demo data

```bash
npm run seed
```

This creates 3 demo users and 20 sample book listings.

**Demo accounts** (password: `demo123456`):
- alice@athenaeum.demo
- bob@athenaeum.demo
- carol@athenaeum.demo

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 6. Instant sign-up (recommended)

For a smoother experience without email confirmation:

1. Supabase Dashboard → **Authentication** → **Providers** → **Email**
2. Turn **OFF** “Confirm email”
3. Save

New users can sign up and log in immediately with email and password.

## Deploy to Vercel

1. Push to GitHub
2. Import the repo in [Vercel](https://vercel.com)
3. Add the three environment variables from `.env.local`
4. Deploy

## Project Structure

```
src/
  app/                  # Next.js App Router pages
    auth/               # Login & signup
    browse/             # Search & filter books
    books/[id]/         # Book detail page
    sell/               # Multi-step listing form
    dashboard/          # User dashboard
    messages/           # In-app messaging
    wishlist/           # Saved books
  components/           # React components
  lib/                  # Utilities, types, Supabase clients
supabase/
  schema.sql            # Database schema + RLS policies
  seed.ts               # Demo data seed script
```

## Database Schema

- `users` — Profiles (extends auth.users)
- `books` — Book listings
- `book_images` — Up to 4 photos per book
- `wishlists` — Saved books
- `conversations` — Buyer/seller threads
- `messages` — Chat messages (realtime enabled)

All tables have Row Level Security (RLS) policies ensuring users can only edit their own data.

## License

MIT
