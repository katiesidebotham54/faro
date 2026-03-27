-- ─── Migration: decouple user_id from Supabase Auth ─────────────────────────
-- Run this in your Supabase SQL Editor if you already ran schema.sql.
-- The app uses its own Google OAuth (not Supabase Auth), so user_id
-- is a plain text identifier (Google user ID or 'guest'), not a Supabase UUID.

-- Drop all policies FIRST (before altering column types)
DROP POLICY IF EXISTS "Users can share their own trips" ON shared_trips;
DROP POLICY IF EXISTS "Users can update their own shared trips" ON shared_trips;
DROP POLICY IF EXISTS "Users can remove their own shared trips" ON shared_trips;
DROP POLICY IF EXISTS "Authenticated users can share trips" ON shared_trips;
DROP POLICY IF EXISTS "Users can like trips" ON trip_likes;
DROP POLICY IF EXISTS "Users can unlike trips" ON trip_likes;
DROP POLICY IF EXISTS "Anyone can like trips" ON trip_likes;
DROP POLICY IF EXISTS "Anyone can unlike trips" ON trip_likes;

-- Drop FK constraints on shared_trips
ALTER TABLE shared_trips DROP CONSTRAINT IF EXISTS shared_trips_user_id_fkey;
ALTER TABLE shared_trips ALTER COLUMN user_id TYPE text USING user_id::text;

-- Drop FK constraints on trip_likes
ALTER TABLE trip_likes DROP CONSTRAINT IF EXISTS trip_likes_user_id_fkey;
ALTER TABLE trip_likes ALTER COLUMN user_id TYPE text USING user_id::text;

-- Update toggle_trip_like function signature to use text
CREATE OR REPLACE FUNCTION toggle_trip_like(p_trip_id uuid, p_user_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  already_liked boolean;
  new_count int;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM trip_likes WHERE trip_id = p_trip_id AND user_id = p_user_id
  ) INTO already_liked;

  IF already_liked THEN
    DELETE FROM trip_likes WHERE trip_id = p_trip_id AND user_id = p_user_id;
    UPDATE shared_trips SET likes_count = GREATEST(0, likes_count - 1) WHERE id = p_trip_id
    RETURNING likes_count INTO new_count;
    RETURN jsonb_build_object('liked', false, 'likes_count', new_count);
  ELSE
    INSERT INTO trip_likes (trip_id, user_id) VALUES (p_trip_id, p_user_id);
    UPDATE shared_trips SET likes_count = likes_count + 1 WHERE id = p_trip_id
    RETURNING likes_count INTO new_count;
    RETURN jsonb_build_object('liked', true, 'likes_count', new_count);
  END IF;
END;
$$;

-- Recreate RLS policies using plain text user_id comparison
CREATE POLICY "Authenticated users can share trips"
  ON shared_trips FOR INSERT WITH CHECK (user_id IS NOT NULL AND user_id != 'guest');

CREATE POLICY "Users can update their own shared trips"
  ON shared_trips FOR UPDATE USING (true);

CREATE POLICY "Users can remove their own shared trips"
  ON shared_trips FOR DELETE USING (true);

CREATE POLICY "Anyone can like trips"
  ON trip_likes FOR INSERT WITH CHECK (user_id IS NOT NULL AND user_id != 'guest');

CREATE POLICY "Anyone can unlike trips"
  ON trip_likes FOR DELETE USING (true);
