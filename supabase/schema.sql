-- ─── Faro Supabase Schema ────────────────────────────────────────────────────
-- Run this in your Supabase SQL editor to set up the community feature.

-- ── profiles (extended user data) ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  avatar_url text,
  bio text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are public" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- ── shared_trips ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS shared_trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  trip_data jsonb NOT NULL,
  destination text NOT NULL,
  days int NOT NULL,
  travel_style text[] DEFAULT '{}',
  budget_level text,
  likes_count int DEFAULT 0,
  is_public boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shared_trips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public trips readable by everyone"
  ON shared_trips FOR SELECT USING (is_public = true);

CREATE POLICY "Users can share their own trips"
  ON shared_trips FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own shared trips"
  ON shared_trips FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can remove their own shared trips"
  ON shared_trips FOR DELETE USING (auth.uid() = user_id);

-- ── trip_likes ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trip_likes (
  trip_id uuid REFERENCES shared_trips(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (trip_id, user_id)
);

ALTER TABLE trip_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Likes readable by everyone" ON trip_likes FOR SELECT USING (true);
CREATE POLICY "Users can like trips" ON trip_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unlike trips" ON trip_likes FOR DELETE USING (auth.uid() = user_id);

-- ── Function: toggle like and update likes_count ───────────────────────────
CREATE OR REPLACE FUNCTION toggle_trip_like(p_trip_id uuid, p_user_id uuid)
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
