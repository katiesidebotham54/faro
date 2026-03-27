import { supabase, isSupabaseConfigured } from './supabase';
import { Trip } from '@/types';

export interface SharedTrip {
  id: string;
  user_id: string;
  display_name: string | null;
  destination: string;
  days: number;
  travel_style: string[];
  budget_level: string | null;
  likes_count: number;
  user_liked: boolean;
  trip_data: Trip;
  created_at: string;
}

// ─── Fetch community feed ─────────────────────────────────────────────────────

export const fetchCommunityTrips = async (
  currentUserId?: string,
  limit = 20,
  offset = 0,
): Promise<SharedTrip[]> => {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('shared_trips')
    .select('*')
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error || !data) return [];

  let likedIds = new Set<string>();
  if (currentUserId) {
    const { data: likes } = await supabase
      .from('trip_likes')
      .select('trip_id')
      .eq('user_id', currentUserId)
      .in('trip_id', data.map(t => t.id));
    likedIds = new Set((likes ?? []).map((l: { trip_id: string }) => l.trip_id));
  }

  return data.map(row => ({ ...row, user_liked: likedIds.has(row.id) }));
};

// ─── Share a trip ─────────────────────────────────────────────────────────────

export const shareTripToCommunity = async (
  trip: Trip,
  userId: string,
  displayName: string | null,
): Promise<{ id: string } | null> => {
  if (!isSupabaseConfigured) return null;
  if (!userId || userId === 'guest') return null; // guests cannot share

  const { data, error } = await supabase
    .from('shared_trips')
    .insert({
      user_id: userId,
      display_name: displayName,
      trip_data: trip,
      destination: trip.input.destination,
      days: trip.input.days,
      travel_style: trip.input.travelStyle ?? [],
      budget_level: trip.input.budgetLevel ?? null,
    })
    .select('id')
    .single();

  if (error || !data) return null;
  return { id: data.id };
};

// ─── Remove from community ────────────────────────────────────────────────────

export const removeSharedTrip = async (sharedTripId: string): Promise<boolean> => {
  if (!isSupabaseConfigured) return false;
  const { error } = await supabase.from('shared_trips').delete().eq('id', sharedTripId);
  return !error;
};

// ─── Toggle like ──────────────────────────────────────────────────────────────

export const toggleLike = async (
  tripId: string,
  userId: string,
): Promise<{ liked: boolean; likes_count: number } | null> => {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase.rpc('toggle_trip_like', {
    p_trip_id: tripId,
    p_user_id: userId,
  });

  if (error || !data) return null;
  return data as { liked: boolean; likes_count: number };
};

// ─── Check if a trip is already shared ───────────────────────────────────────

export const getSharedTripId = async (
  tripId: string,
  userId: string,
): Promise<string | null> => {
  if (!isSupabaseConfigured) return null;

  const { data } = await supabase
    .from('shared_trips')
    .select('id')
    .eq('user_id', userId)
    // trip_data->>'id' matches the local trip id
    .filter('trip_data->>id', 'eq', tripId)
    .maybeSingle();

  return data?.id ?? null;
};
