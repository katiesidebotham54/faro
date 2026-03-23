import { TripState } from './tripStore';
import { ItineraryDay, Activity } from '@/types';

/** All days of the current itinerary, or empty array */
export const selectCurrentDays = (state: TripState): ItineraryDay[] =>
  state.currentTrip?.itinerary.itinerary ?? [];

/** Number of days in the current itinerary */
export const selectDayCount = (state: TripState): number =>
  state.currentTrip?.itinerary.itinerary.length ?? 0;

/** Total estimated cost across all activities */
export const selectTotalCost = (state: TripState): number =>
  state.currentTrip?.itinerary.itinerary.reduce(
    (sum, day) => sum + day.activities.reduce((s, a) => s + a.cost, 0),
    0,
  ) ?? 0;

/** Total activity count across all days */
export const selectActivityCount = (state: TripState): number =>
  state.currentTrip?.itinerary.itinerary.reduce(
    (s, d) => s + d.activities.length,
    0,
  ) ?? 0;

/** All activities flattened into a single array */
export const selectAllActivities = (state: TripState): Activity[] =>
  state.currentTrip?.itinerary.itinerary.flatMap(d => d.activities) ?? [];

/** Whether a current trip is loaded */
export const selectHasCurrentTrip = (state: TripState): boolean =>
  !!state.currentTrip;

/** Whether the previous itinerary snapshot is available for undo */
export const selectCanUndo = (state: TripState): boolean =>
  !!state.previousItinerary && !!state.currentTrip;

/** Trip input destination shorthand */
export const selectDestination = (state: TripState): string =>
  state.currentTrip?.input.destination ?? state.tripInput.destination ?? '';
