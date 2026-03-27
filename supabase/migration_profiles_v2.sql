-- ─── Migration: extend profiles table for personalization ────────────────────
-- Run this in your Supabase SQL Editor.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS home_airport text,
  ADD COLUMN IF NOT EXISTS preferred_airlines text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS preferred_hotels text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS travel_style text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS dietary_restrictions text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS places_traveled text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS places_wishlist text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- ─── Storage: avatars bucket ──────────────────────────────────────────────────
-- Create the bucket via the Supabase dashboard (Storage → New bucket → "avatars", public).
-- Then run these policies:

CREATE POLICY "Avatar images are publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
