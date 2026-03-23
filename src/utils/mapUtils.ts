import { ItineraryDay, Activity } from '@/types';

export interface MapPin {
  id: string;
  activityId: string;
  dayIndex: number;
  dayNumber: number;
  activityIndex: number;
  coordinate: { latitude: number; longitude: number };
  title: string;
  category: Activity['category'];
  time: string;
  cost: number;
  duration: number;
  description: string;
  locationName: string;
}

// One colour per day (up to 14 days), cycling if longer
const DAY_COLORS = [
  '#4F6EF7', '#FF6B6B', '#4CAF50', '#FFB347', '#AB47BC',
  '#00BCD4', '#FF5722', '#8BC34A', '#E91E63', '#03A9F4',
  '#FFC107', '#009688', '#673AB7', '#F44336',
];

export const getDayColor = (dayIndex: number): string =>
  DAY_COLORS[dayIndex % DAY_COLORS.length];

export const buildMapPins = (days: ItineraryDay[]): MapPin[] =>
  days.flatMap((day, di) =>
    day.activities
      .filter(a => a.location.lat !== 0 && a.location.lng !== 0)
      .map((a, ai) => ({
        id: `${day.day}-${a.id}`,
        activityId: a.id,
        dayIndex: di,
        dayNumber: day.day,
        activityIndex: ai,
        coordinate: { latitude: a.location.lat, longitude: a.location.lng },
        title: a.name,
        category: a.category,
        time: a.time,
        cost: a.cost,
        duration: a.duration,
        description: a.description,
        locationName: a.location.name,
      })),
  );

export const buildRouteForDay = (
  days: ItineraryDay[],
  dayIndex: number,
): { latitude: number; longitude: number }[] =>
  days[dayIndex]?.activities
    .filter(a => a.location.lat !== 0 && a.location.lng !== 0)
    .map(a => ({ latitude: a.location.lat, longitude: a.location.lng })) ?? [];

/** Compute a bounding region that fits all pins with padding */
export const fitRegion = (
  pins: MapPin[],
): { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number } => {
  if (pins.length === 0) {
    return { latitude: 35.6762, longitude: 139.6503, latitudeDelta: 0.1, longitudeDelta: 0.1 };
  }
  const lats = pins.map(p => p.coordinate.latitude);
  const lngs = pins.map(p => p.coordinate.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const pad = 0.05;
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(maxLat - minLat + pad, 0.02),
    longitudeDelta: Math.max(maxLng - minLng + pad, 0.02),
  };
};
