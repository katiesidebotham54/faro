import { supabase, isSupabaseConfigured } from './supabase';
import { UserProfile } from '@/types';

// ─── DB row → UserProfile ─────────────────────────────────────────────────────
function rowToProfile(row: Record<string, any>): UserProfile {
  return {
    id: row.id,
    displayName: row.display_name ?? null,
    avatarUrl: row.avatar_url ?? null,
    homeAirport: row.home_airport ?? null,
    preferredAirlines: row.preferred_airlines ?? [],
    preferredHotels: row.preferred_hotels ?? [],
    travelStyle: row.travel_style ?? [],
    dietaryRestrictions: row.dietary_restrictions ?? [],
    placesTraveled: row.places_traveled ?? [],
    placesWishlist: row.places_wishlist ?? [],
    updatedAt: row.updated_at ?? null,
  };
}

// ─── Fetch ────────────────────────────────────────────────────────────────────
export const fetchProfile = async (userId: string): Promise<UserProfile | null> => {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) { console.error('[Profile] fetch error:', error.message); return null; }
  if (!data) return null;
  return rowToProfile(data);
};

// ─── Upsert ───────────────────────────────────────────────────────────────────
export const upsertProfile = async (
  userId: string,
  updates: Partial<Omit<UserProfile, 'id' | 'updatedAt'>>,
): Promise<{ profile: UserProfile | null; error: string | null }> => {
  if (!isSupabaseConfigured) return { profile: null, error: 'Supabase not configured' };

  // Ensure the JWT is loaded from AsyncStorage before any write —
  // without this, auth.uid() can be null and RLS INSERT policy fails.
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { profile: null, error: 'Not authenticated. Please sign in again.' };

  const row: Record<string, any> = { id: userId, updated_at: new Date().toISOString() };
  if (updates.displayName !== undefined) row.display_name = updates.displayName;
  if (updates.avatarUrl !== undefined) row.avatar_url = updates.avatarUrl;
  if (updates.homeAirport !== undefined) row.home_airport = updates.homeAirport;
  if (updates.preferredAirlines !== undefined) row.preferred_airlines = updates.preferredAirlines;
  if (updates.preferredHotels !== undefined) row.preferred_hotels = updates.preferredHotels;
  if (updates.travelStyle !== undefined) row.travel_style = updates.travelStyle;
  if (updates.dietaryRestrictions !== undefined) row.dietary_restrictions = updates.dietaryRestrictions;
  if (updates.placesTraveled !== undefined) row.places_traveled = updates.placesTraveled;
  if (updates.placesWishlist !== undefined) row.places_wishlist = updates.placesWishlist;

  const { data, error } = await supabase
    .from('profiles')
    .upsert(row, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    console.error('[Profile] upsert error:', error.message);
    return { profile: null, error: error.message };
  }
  return { profile: rowToProfile(data), error: null };
};

// ─── Avatar upload ────────────────────────────────────────────────────────────
export const uploadAvatar = async (userId: string, imageUri: string): Promise<string> => {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');

  const response = await fetch(imageUri);
  const blob = await response.blob();
  const path = `${userId}/avatar.jpg`;

  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, blob, { upsert: true, contentType: 'image/jpeg' });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return `${data.publicUrl}?t=${Date.now()}`;
};
