import { useEffect } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { useTripStore } from '@/store';
import { cacheTrip, loadCachedTrip } from '@/services/offlineService';

/**
 * Registers a single NetInfo listener that:
 * - Tracks isOnline in the global trip store
 * - Caches the current trip to AsyncStorage whenever it changes (online)
 * - Loads the cached trip when going offline with no current trip
 *
 * Call once from the root layout.
 */
export const useOffline = () => {
  const { setIsOnline, currentTrip, setCurrentTrip } = useTripStore();

  // Cache whenever the trip changes (only when online)
  useEffect(() => {
    const online = useTripStore.getState().isOnline;
    if (online && currentTrip) {
      cacheTrip(currentTrip).catch(() => {});
    }
  }, [currentTrip]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const online = state.isConnected ?? true;
      setIsOnline(online);

      if (!online) {
        const { currentTrip: trip } = useTripStore.getState();
        if (!trip) {
          loadCachedTrip().then(cached => {
            if (cached) setCurrentTrip(cached);
          }).catch(() => {});
        }
      }
    });

    return unsubscribe;
  }, []);
};
