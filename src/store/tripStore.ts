import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trip, TripInput, TripStatus, Itinerary, ChatMessage } from '@/types';

export interface TripState {
  currentTrip: Trip | null;
  savedTrips: Trip[];
  tripInput: Partial<TripInput>;
  chatHistory: ChatMessage[];
  isGenerating: boolean;
  isOnline: boolean;
  /** Snapshot of the itinerary before the last updateItinerary call — used for undo */
  previousItinerary: Itinerary | null;

  setCurrentTrip: (trip: Trip | null) => void;
  setSavedTrips: (trips: Trip[]) => void;
  addSavedTrip: (trip: Trip) => void;
  setTripInput: (input: Partial<TripInput>) => void;
  updateItinerary: (itinerary: Itinerary) => void;
  undoItinerary: () => void;
  addChatMessage: (message: ChatMessage) => void;
  clearChatHistory: () => void;
  updateTripStatus: (tripId: string, status: TripStatus) => void;
  setGenerating: (generating: boolean) => void;
  setIsOnline: (online: boolean) => void;
  resetTrip: () => void;
}

type PersistedSlice = Pick<TripState, 'tripInput' | 'chatHistory'>;

export const useTripStore = create<TripState>()(
  persist(
    set => ({
      currentTrip: null,
      savedTrips: [],
      tripInput: {},
      chatHistory: [],
      isGenerating: false,
      isOnline: true,
      previousItinerary: null,

      setCurrentTrip: currentTrip => set({ currentTrip }),
      setSavedTrips: savedTrips => set({ savedTrips }),
      addSavedTrip: trip =>
        set(state => ({ savedTrips: [trip, ...state.savedTrips] })),
      setTripInput: input =>
        set(state => ({ tripInput: { ...state.tripInput, ...input } })),

      updateItinerary: itinerary =>
        set(state => ({
          previousItinerary: state.currentTrip?.itinerary ?? null,
          currentTrip: state.currentTrip
            ? { ...state.currentTrip, itinerary }
            : null,
        })),

      undoItinerary: () =>
        set(state => {
          if (!state.previousItinerary || !state.currentTrip) return {};
          return {
            currentTrip: { ...state.currentTrip, itinerary: state.previousItinerary },
            previousItinerary: null,
          };
        }),

      updateTripStatus: (tripId, status) =>
        set(state => ({
          savedTrips: state.savedTrips.map(t =>
            t.id === tripId ? { ...t, status, updatedAt: new Date().toISOString() } : t,
          ),
          currentTrip:
            state.currentTrip?.id === tripId
              ? { ...state.currentTrip, status }
              : state.currentTrip,
        })),

      addChatMessage: message =>
        set(state => ({ chatHistory: [...state.chatHistory, message] })),
      clearChatHistory: () => set({ chatHistory: [] }),
      setGenerating: isGenerating => set({ isGenerating }),
      setIsOnline: isOnline => set({ isOnline }),

      resetTrip: () =>
        set({
          currentTrip: null,
          tripInput: {},
          chatHistory: [],
          isGenerating: false,
          previousItinerary: null,
        }),
    }),
    {
      name: '@faro/trip-store',
      storage: createJSONStorage<PersistedSlice>(() => AsyncStorage),
      partialize: (state): PersistedSlice => ({
        tripInput: state.tripInput,
        chatHistory: state.chatHistory,
      }),
    },
  ),
);

// ─── Dev logger ───────────────────────────────────────────────────────────────

if (__DEV__) {
  useTripStore.subscribe(state => {
    // Minimal log: action name would need middleware — just log key shape changes
    console.log('[TripStore]', {
      hasTrip: !!state.currentTrip,
      destination: state.currentTrip?.input.destination,
      isGenerating: state.isGenerating,
      isOnline: state.isOnline,
      chatMessages: state.chatHistory.length,
    });
  });
}
