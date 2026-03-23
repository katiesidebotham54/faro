import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { CalendarMonth, CalendarDay, interpolateColor } from '@/utils';
import { COLORS, SPACING } from '@/constants';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Low density → muted blue; high density → vivid primary
const DENSITY_LOW = '#1e2a4a';
const DENSITY_HIGH = '#4F6EF7';

interface Props {
  month: CalendarMonth;
  selectedDate: string | null;
  onDayPress: (day: CalendarDay) => void;
}

export function CalendarGrid({ month, selectedDate, onDayPress }: Props) {
  return (
    <View style={styles.container}>
      {/* Month label */}
      <Text style={styles.monthLabel}>{month.label}</Text>

      {/* Day-of-week headers */}
      <View style={styles.dowRow}>
        {DOW.map(d => (
          <Text key={d} style={styles.dowText}>{d}</Text>
        ))}
      </View>

      {/* Weeks */}
      {month.weeks.map((week, wi) => (
        <View key={wi} style={styles.weekRow}>
          {week.map((day, di) => {
            if (!day || !day.isCurrentMonth) {
              return <View key={di} style={styles.cell} />;
            }

            const isSelected = day.date === selectedDate;
            const bgColor = day.isTripDay
              ? interpolateColor(DENSITY_LOW, DENSITY_HIGH, 0.3 + day.density * 0.7)
              : day.isTrip
              ? '#1a2035'
              : 'transparent';

            return (
              <TouchableOpacity
                key={di}
                style={[
                  styles.cell,
                  { backgroundColor: bgColor },
                  day.isToday && styles.cellToday,
                  isSelected && styles.cellSelected,
                ]}
                onPress={() => day.isTripDay && onDayPress(day)}
                disabled={!day.isTripDay}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dayNum,
                    day.isTripDay && styles.dayNumTrip,
                    day.isToday && styles.dayNumToday,
                    isSelected && styles.dayNumSelected,
                  ]}
                >
                  {day.dayOfMonth}
                </Text>

                {day.isTripDay && (
                  <View style={[styles.badge, isSelected && styles.badgeSelected]}>
                    <Text style={styles.badgeText}>{day.activityCount}</Text>
                  </View>
                )}

                {day.isTripDay && day.tripDayNumber !== null && (
                  <Text style={[styles.tripLabel, isSelected && styles.tripLabelSelected]}>
                    D{day.tripDayNumber}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const CELL_SIZE = 46;

const styles = StyleSheet.create({
  container: { marginBottom: SPACING.lg },
  monthLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  dowRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  dowText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  cell: {
    flex: 1,
    height: CELL_SIZE,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 1,
    position: 'relative',
  },
  cellToday: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  cellSelected: {
    borderWidth: 2,
    borderColor: '#fff',
  },
  dayNum: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  dayNumTrip: {
    color: COLORS.text,
    fontWeight: '700',
  },
  dayNumToday: {
    color: COLORS.primary,
  },
  dayNumSelected: {
    color: '#fff',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: COLORS.primary + 'CC',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeSelected: {
    backgroundColor: '#ffffff55',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#fff',
  },
  tripLabel: {
    position: 'absolute',
    bottom: 3,
    fontSize: 9,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  tripLabelSelected: {
    color: '#ffffffcc',
  },
});
