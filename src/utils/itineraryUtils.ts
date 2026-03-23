import { Activity, ItineraryDay } from '@/types';

/**
 * Redistribute activity times evenly across a day after reordering.
 * Keeps the first activity's start time and spaces remaining activities
 * based on their durations plus a realistic travel buffer.
 */
export const rebalanceTimes = (activities: Activity[]): Activity[] => {
  if (activities.length === 0) return [];

  const TRAVEL_BUFFER = 20; // minutes between activities
  const [h = 9, m = 0] = activities[0].time.split(':').map(Number);
  let cursor = (isNaN(h) ? 9 : h) * 60 + (isNaN(m) ? 0 : m);

  return activities.map((act, i) => {
    if (i > 0) cursor += TRAVEL_BUFFER;
    const h = Math.floor(cursor / 60) % 24;
    const m = cursor % 60;
    const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    cursor += act.duration;
    // Reset travelMinutes — after manual reorder the AI values are stale
    return { ...act, time, travelMinutes: 0 };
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
