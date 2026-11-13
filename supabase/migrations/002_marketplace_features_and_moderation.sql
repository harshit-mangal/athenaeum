-- Migration 002: Reviews, Reports & Moderation, Notifications, and Search Optimization
-- Version: 002 (Additive, non-destructive, transaction-safe)
-- Author: Athenaeum 2.0 Engineering Team

BEGIN;

-- 1. Ensure UUID extension exists
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Add view_count to public.books for seller analytics
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_books_seller_status ON public.books(seller_id, status);
CREATE INDEX IF NOT EXISTS idx_books_status_created_id ON public.books(status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_users_location_lower ON public.users (LOWER(location));

-- 3. Full-Text Search Vector on public.books
-- Generates weighted tsvector combining title (A), author (B), and description (C)
DO $$ BEGIN
  ALTER TABLE public.books
    ADD COLUMN search_vector tsvector
    GENERATED ALWAYS AS (
      setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(author, '')), 'B') ||
      setweight(to_tsvector('english', coalesce(description, '')), 'C')
    ) STORED;
EXCEPTION
  WHEN duplicate_column THEN null;
END $$;

CREATE INDEX IF NOT EXISTS idx_books_search_vector ON public.books USING GIN(search_vector);

-- 4. Reviews table (Peer reviews for book transactions and sellers)
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE SET NULL,
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT CHECK (char_length(comment) <= 1000),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  -- Constraint: Users cannot review themselves
  CONSTRAINT check_no_self_review CHECK (reviewer_id <> seller_id),
  -- Constraint: A reviewer cannot review the same book twice
  CONSTRAINT unique_reviewer_book UNIQUE (reviewer_id, book_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_seller_id ON public.reviews(seller_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer_id ON public.reviews(reviewer_id);

-- 5. Trigger to automatically recalculate seller rating & rating_count on public.users
CREATE OR REPLACE FUNCTION public.recalculate_seller_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_seller_id UUID;
  v_avg_rating NUMERIC(3,2);
  v_rating_count INTEGER;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_seller_id := OLD.seller_id;
  ELSE
    v_seller_id := NEW.seller_id;
  END IF;

  SELECT
    COALESCE(ROUND(AVG(rating)::numeric, 2), 0),
    COUNT(*)
  INTO v_avg_rating, v_rating_count
  FROM public.reviews
  WHERE seller_id = v_seller_id;

  UPDATE public.users
  SET
    rating = v_avg_rating,
    rating_count = v_rating_count
  WHERE id = v_seller_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS tr_recalculate_seller_rating ON public.reviews;
CREATE TRIGGER tr_recalculate_seller_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.recalculate_seller_rating();

-- 6. Reports & Content Moderation Table
DO $$ BEGIN
  CREATE TYPE public.report_status AS ENUM ('pending', 'reviewed', 'dismissed', 'action_taken');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE public.report_target_type AS ENUM ('book', 'user', 'message');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type public.report_target_type NOT NULL,
  target_id UUID NOT NULL,
  reason TEXT NOT NULL CHECK (char_length(reason) <= 500),
  status public.report_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolution_notes TEXT CHECK (char_length(resolution_notes) <= 1000),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_target ON public.reports(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON public.reports(reporter_id);

-- 7. Notifications Table
DO $$ BEGIN
  CREATE TYPE public.notification_type AS ENUM ('new_message', 'book_sold', 'review_received', 'price_drop', 'system');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recipient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  type public.notification_type NOT NULL,
  title TEXT NOT NULL CHECK (char_length(title) <= 150),
  body TEXT NOT NULL CHECK (char_length(body) <= 500),
  data JSONB DEFAULT '{}'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_id, is_read, created_at DESC);

-- 8. Seller Analytics RPC function
CREATE OR REPLACE FUNCTION public.get_seller_analytics(p_seller_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
DECLARE
  v_active_count INTEGER;
  v_sold_count INTEGER;
  v_total_views BIGINT;
  v_total_revenue NUMERIC(10,2);
  v_result JSONB;
BEGIN
  -- Count active and sold books, sum views and earnings
  SELECT
    COUNT(*) FILTER (WHERE status = 'available'),
    COUNT(*) FILTER (WHERE status = 'sold'),
    COALESCE(SUM(view_count), 0),
    COALESCE(SUM(price) FILTER (WHERE status = 'sold'), 0.00)
  INTO
    v_active_count,
    v_sold_count,
    v_total_views,
    v_total_revenue
  FROM public.books
  WHERE seller_id = p_seller_id;

  v_result := jsonb_build_object(
    'seller_id', p_seller_id,
    'active_listings', v_active_count,
    'sold_listings', v_sold_count,
    'total_views', v_total_views,
    'total_revenue', v_total_revenue
  );

  RETURN v_result;
END;
$$;

-- 9. Row Level Security for Reviews
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Reviews are viewable by everyone" ON public.reviews;
CREATE POLICY "Reviews are viewable by everyone"
  ON public.reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create reviews" ON public.reviews;
CREATE POLICY "Authenticated users can create reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (
    auth.uid() = reviewer_id
    AND reviewer_id <> seller_id
  );

DROP POLICY IF EXISTS "Users can update own reviews" ON public.reviews;
CREATE POLICY "Users can update own reviews"
  ON public.reviews FOR UPDATE
  USING (auth.uid() = reviewer_id);

DROP POLICY IF EXISTS "Users or admins can delete reviews" ON public.reviews;
CREATE POLICY "Users or admins can delete reviews"
  ON public.reviews FOR DELETE
  USING (auth.uid() = reviewer_id OR public.is_admin());

-- 10. Row Level Security for Reports
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Reporters or moderators can view reports" ON public.reports;
CREATE POLICY "Reporters or moderators can view reports"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_moderator_or_admin());

DROP POLICY IF EXISTS "Authenticated users can submit reports" ON public.reports;
CREATE POLICY "Authenticated users can submit reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Only moderators or admins can update reports" ON public.reports;
CREATE POLICY "Only moderators or admins can update reports"
  ON public.reports FOR UPDATE
  USING (public.is_moderator_or_admin());

DROP POLICY IF EXISTS "Only admins can delete reports" ON public.reports;
CREATE POLICY "Only admins can delete reports"
  ON public.reports FOR DELETE
  USING (public.is_admin());

-- 11. Row Level Security for Notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Recipients can view own notifications" ON public.notifications;
CREATE POLICY "Recipients can view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "Recipients can update own notifications" ON public.notifications;
CREATE POLICY "Recipients can update own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "Recipients can delete own notifications" ON public.notifications;
CREATE POLICY "Recipients can delete own notifications"
  ON public.notifications FOR DELETE
  USING (auth.uid() = recipient_id);

COMMIT;
