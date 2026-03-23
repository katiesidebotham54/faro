import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trip } from '@/types';

const STORAGE_KEY = '@faro/saved_trips';

export const loadTrips = async (): Promise<Trip[]> => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
};

export const saveTrip = async (trip: Trip): Promise<void> => {
  const existing = await loadTrips();
  const idx = existing.findIndex(t => t.id === trip.id);
  if (idx >= 0) {
    existing[idx] = { ...trip, updatedAt: new Date().toISOString() };
  } else {
    existing.unshift(trip); // newest first
  }
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
};

export const deleteTrip = async (id: string): Promise<void> => {
  const existing = await loadTrips();
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(existing.filter(t => t.id !== id)),
  );
};

export const duplicateTrip = async (trip: Trip): Promise<Trip> => {
  const { generateId } = await import('@/utils');
  const copy: Trip = {
    ...trip,
    id: generateId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await saveTrip(copy);
  return copy;
};
