import { Activity, ItineraryDay } from '@/types';

// Straight-line distance in km between two lat/lng points
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Estimate travel minutes between two activities using Haversine distance
// Assumes ~5 km/h urban walking pace; falls back to 15 min when no coords
function estimateTravelMinutes(from: Activity, to: Activity): number {
  const { lat: lat1, lng: lng1 } = from.location;
  const { lat: lat2, lng: lng2 } = to.location;
  if (lat1 && lng1 && lat2 && lng2) {
    const km = haversineKm(lat1, lng1, lat2, lng2);
    return Math.max(5, Math.min(Math.round(km * 12), 45)); // 12 min/km, 5–45 min range
  }
  return 15;
}

/**
 * Redistribute activity times across a day after reordering.
 * Keeps the first activity's start time. Estimates commute between each
 * pair of adjacent activities using their coordinates (Haversine).
 */
export const rebalanceTimes = (activities: Activity[]): Activity[] => {
  if (activities.length === 0) return [];

  const [h = 9, m = 0] = activities[0].time.split(':').map(Number);
  let cursor = (isNaN(h) ? 9 : h) * 60 + (isNaN(m) ? 0 : m);

  return activities.map((act, i) => {
    const prev = i > 0 ? activities[i - 1] : null;
    const travelMinutes = prev ? estimateTravelMinutes(prev, act) : 0;
    if (i > 0) cursor += travelMinutes;
    const hh = Math.floor(cursor / 60) % 24;
    const mm = cursor % 60;
    const time = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    cursor += act.duration;
    return { ...act, time, travelMinutes };
  });
};

/**
 * Reorder activities within a single day and rebalance times.
 */
export const reorderActivitiesInDay = (
  days: ItineraryDay[],
  dayIndex: number,
  from: number,
  to: number,
): ItineraryDay[] => {
  const day = days[dayIndex];
  const activities = [...day.activities];
  const [moved] = activities.splice(from, 1);
  activities.splice(to, 0, moved);
  const rebalanced = rebalanceTimes(activities);
  return days.map((d, i) => (i === dayIndex ? { ...d, activities: rebalanced } : d));
};

/**
 * Delete an activity from a day and rebalance times.
 */
export const deleteActivity = (
  days: ItineraryDay[],
  dayIndex: number,
  activityId: string,
): ItineraryDay[] => {
  const day = days[dayIndex];
  const updated = rebalanceTimes(day.activities.filter(a => a.id !== activityId));
  return days.map((d, i) => (i === dayIndex ? { ...d, activities: updated } : d));
};

/**
 * Move an activity from one day to another and rebalance both days.
 */
export const moveActivityToDay = (
  days: ItineraryDay[],
  fromDayIndex: number,
  toDayIndex: number,
  activityId: string,
): ItineraryDay[] => {
  const fromDay = days[fromDayIndex];
  const activity = fromDay.activities.find(a => a.id === activityId);
  if (!activity) return days;

  const updatedFrom = {
    ...fromDay,
    activities: rebalanceTimes(fromDay.activities.filter(a => a.id !== activityId)),
  };

  const toDay = days[toDayIndex];
  const updatedTo = {
    ...toDay,
    activities: rebalanceTimes([...toDay.activities, activity]),
  };

  return days.map((d, i) => {
    if (i === fromDayIndex) return updatedFrom;
    if (i === toDayIndex) return updatedTo;
    return d;
  });
};
