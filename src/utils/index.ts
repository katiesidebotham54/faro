import { ActivityCategory } from '@/types';
export { rebalanceTimes, reorderActivitiesInDay, moveActivityToDay, deleteActivity } from './itineraryUtils';
export { buildMapPins, buildRouteForDay, fitRegion, getDayColor } from './mapUtils';
export type { MapPin } from './mapUtils';
export { buildCalendarMonths, buildDateMap, interpolateColor } from './calendarUtils';
export type { CalendarDay, CalendarMonth } from './calendarUtils';

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

export const formatTime = (time: string): string => {
  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`;
};

export const formatCurrency = (amount: number, currency = 'USD'): string => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
};

export const getDaysBetween = (start: string, end: string): number => {
  const startDate = new Date(start);
  const endDate = new Date(end);
  return Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
};

export const generateId = (): string => {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
};

export const getCategoryColor = (category: ActivityCategory): string => {
  const colors: Record<ActivityCategory, string> = {
    sightseeing: '#2E5C8A', // brand primary — landmarks & exploration
    food: '#FF6B6B',        // brand secondary — dining & energy
    transport: '#4ECDC4',   // brand accent — getting around
    accommodation: '#4CAF50', // green — comfort & rest
    activity: '#FF9800',    // orange — adventure
  };
  return colors[category] ?? '#A0A0C0';
};

export const getCategoryIcon = (category: ActivityCategory): string => {
  const icons: Record<ActivityCategory, string> = {
    sightseeing: '🏛️',
    food: '🍽️',
    transport: '🚗',
    accommodation: '🏨',
    activity: '🎯',
  };
  return icons[category] ?? '📍';
};
