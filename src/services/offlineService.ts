import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trip } from '@/types';

const CACHE_KEY = '@faro/cached_trip';

export const cacheTrip = async (trip: Trip): Promise<void> => {
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(trip));
};

export const loadCachedTrip = async (): Promise<Trip | null> => {
  const raw = await AsyncStorage.getItem(CACHE_KEY);
  return raw ? (JSON.parse(raw) as Trip) : null;
};

export const clearCachedTrip = async (): Promise<void> => {
  await AsyncStorage.removeItem(CACHE_KEY);
};
