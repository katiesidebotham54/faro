import { useEffect, useCallback, useState } from 'react';
import { useTripStore } from '@/store';
import { loadTrips, saveTrip, deleteTrip, duplicateTrip } from '@/services/tripsService';
import { normalizeError } from '@/services/errorService';
import { useToast } from '@/hooks/useToast';
import { Trip } from '@/types';

export const useTrips = () => {
  const { savedTrips, setSavedTrips, addSavedTrip, currentTrip, setCurrentTrip } = useTripStore();
  const [isLoading, setIsLoading] = useState(false);
  const showToast = useToast();

  // Load from AsyncStorage on mount
  useEffect(() => {
    (async () => {
      setIsLoading(true);
      try {
        const trips = await loadTrips();
        setSavedTrips(trips);
      } catch (e) {
        showToast(normalizeError(e), 'error');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const save = useCallback(async (trip: Trip) => {
    try {
      await saveTrip(trip);
      const updated = await loadTrips();
      setSavedTrips(updated);
    } catch (e) {
      showToast(normalizeError(e), 'error');
    }
  }, [setSavedTrips, showToast]);

  const remove = useCallback(async (id: string) => {
    try {
      await deleteTrip(id);
      const updated = await loadTrips();
      setSavedTrips(updated);
    } catch (e) {
      showToast(normalizeError(e), 'error');
    }
  }, [setSavedTrips, showToast]);

  const duplicate = useCallback(async (trip: Trip): Promise<Trip> => {
    const copy = await duplicateTrip(trip);
    addSavedTrip(copy);
    return copy;
  }, [addSavedTrip]);

  const open = useCallback((trip: Trip) => {
    setCurrentTrip(trip);
  }, [setCurrentTrip]);

  // Auto-save current trip whenever it changes
  const saveCurrentTrip = useCallback(async () => {
    if (!currentTrip) return;
    await save(currentTrip);
  }, [currentTrip, save]);

  return { savedTrips, isLoading, save, remove, duplicate, open, saveCurrentTrip };
};
