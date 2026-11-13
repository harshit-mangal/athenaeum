-- Rollback for Migration 002: Reviews, Reports & Moderation, Notifications, and Search Optimization
-- CAUTION: Run only if rolling back Migration 002.

BEGIN;

-- 1. Drop Notifications RLS policies and table
DROP POLICY IF EXISTS "Recipients can delete own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Recipients can update own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Recipients can view own notifications" ON public.notifications;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TYPE IF EXISTS public.notification_type;

-- 2. Drop Reports RLS policies and table
DROP POLICY IF EXISTS "Only admins can delete reports" ON public.reports;
DROP POLICY IF EXISTS "Only moderators or admins can update reports" ON public.reports;
DROP POLICY IF EXISTS "Authenticated users can submit reports" ON public.reports;
DROP POLICY IF EXISTS "Reporters or moderators can view reports" ON public.reports;
DROP TABLE IF EXISTS public.reports CASCADE;
DROP TYPE IF EXISTS public.report_target_type;
DROP TYPE IF EXISTS public.report_status;

-- 3. Drop Reviews triggers, function, policies, and table
DROP TRIGGER IF EXISTS tr_recalculate_seller_rating ON public.reviews;
DROP FUNCTION IF EXISTS public.recalculate_seller_rating();
DROP POLICY IF EXISTS "Users or admins can delete reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users can update own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Authenticated users can create reviews" ON public.reviews;
DROP POLICY IF EXISTS "Reviews are viewable by everyone" ON public.reviews;
DROP TABLE IF EXISTS public.reviews CASCADE;

-- 4. Drop Seller Analytics function
DROP FUNCTION IF EXISTS public.get_seller_analytics(UUID);

-- 5. Drop search vector and added columns on books
DROP INDEX IF EXISTS idx_books_search_vector;
ALTER TABLE public.books DROP COLUMN IF EXISTS search_vector;
DROP INDEX IF EXISTS idx_users_location_lower;
DROP INDEX IF EXISTS idx_books_status_created_id;
DROP INDEX IF EXISTS idx_books_seller_status;
ALTER TABLE public.books DROP COLUMN IF EXISTS view_count;

COMMIT;
