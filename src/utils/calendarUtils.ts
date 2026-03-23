import { ItineraryDay } from '@/types';

export interface CalendarDay {
  date: string;        // YYYY-MM-DD
  dayOfMonth: number;
  isTrip: boolean;
  isTripDay: boolean;  // has activities
  tripDayNumber: number | null;
  activityCount: number;
  density: number;     // 0-1, for colour intensity
  isToday: boolean;
  isCurrentMonth: boolean;
}

export interface CalendarMonth {
  year: number;
  month: number;       // 0-indexed
  label: string;
  weeks: (CalendarDay | null)[][];
}

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

const pad = (n: number) => String(n).padStart(2, '0');
const toYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = toYMD(new Date());

/**
 * Build a map of date → itinerary day for quick lookup.
 */
export const buildDateMap = (
  days: ItineraryDay[],
): Map<string, ItineraryDay> => {
  const map = new Map<string, ItineraryDay>();
  days.forEach(d => map.set(d.date, d));
  return map;
};

/**
 * Build calendar month grids covering the full trip date range.
 */
export const buildCalendarMonths = (
  days: ItineraryDay[],
): CalendarMonth[] => {
  if (days.length === 0) return [];

  const dateMap = buildDateMap(days);
  const maxCount = Math.max(...days.map(d => d.activities.length), 1);

  const firstDate = new Date(days[0].date + 'T00:00:00');
  const lastDate = new Date(days[days.length - 1].date + 'T00:00:00');

  const months: CalendarMonth[] = [];
  const cursor = new Date(firstDate.getFullYear(), firstDate.getMonth(), 1);

  while (cursor <= lastDate) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDow = new Date(year, month, 1).getDay(); // 0=Sun

    const cells: CalendarDay[] = [];

    // Leading empty cells
    for (let i = 0; i < firstDow; i++) {
      cells.push(buildEmptyCell(year, month, -i - 1));
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const date = `${year}-${pad(month + 1)}-${pad(d)}`;
      const itDay = dateMap.get(date);
      const actCount = itDay?.activities.length ?? 0;
      cells.push({
        date,
        dayOfMonth: d,
        isTrip: date >= days[0].date && date <= days[days.length - 1].date,
        isTripDay: !!itDay,
        tripDayNumber: itDay ? itDay.day : null,
        activityCount: actCount,
        density: actCount / maxCount,
        isToday: date === today,
        isCurrentMonth: true,
      });
    }

    // Chunk into weeks of 7
    const weeks: (CalendarDay | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      const week = cells.slice(i, i + 7);
      while (week.length < 7) week.push(null);
      weeks.push(week);
    }

    months.push({ year, month, label: `${MONTHS[month]} ${year}`, weeks });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
};

const buildEmptyCell = (year: number, month: number, offset: number): CalendarDay => ({
  date: '',
  dayOfMonth: offset,
  isTrip: false,
  isTripDay: false,
  tripDayNumber: null,
  activityCount: 0,
  density: 0,
  isToday: false,
  isCurrentMonth: false,
});

/** Interpolate between two hex colours by t (0-1) */
export const interpolateColor = (hex1: string, hex2: string, t: number): string => {
  const parse = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parse(hex1);
  const [r2, g2, b2] = parse(hex2);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${b})`;
};
