import { View, Text, StyleSheet } from 'react-native';
import { ItineraryDay } from '@/types';
import { COLORS, SPACING } from '@/constants';
import { formatDate, formatCurrency } from '@/utils';
import { ActivityCard } from './ActivityCard';

interface Props {
  day: ItineraryDay;
  onActivityPress?: (activityId: string) => void;
}

export function DayCard({ day, onActivityPress }: Props) {
  const totalCost = day.activities.reduce((sum, a) => sum + a.cost, 0);
  const activityCount = day.activities.length;

  return (
    <View style={styles.container}>
      {/* Day header */}
      <View style={styles.header}>
        <View style={styles.dayBadge}>
          <Text style={styles.dayNumber}>Day {day.day}</Text>
        </View>
        <View style={styles.headerMeta}>
          <Text style={styles.date}>{formatDate(day.date)}</Text>
          <Text style={styles.stats}>
            {activityCount} activities
            {totalCost > 0 ? ` · est. ${formatCurrency(totalCost)}` : ''}
          </Text>
        </View>
      </View>

      {/* Activities */}
      {day.activities.length > 0 ? (
        <View style={styles.activities}>
          {day.activities.map((activity, i) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              isLast={i === day.activities.length - 1}
              onPress={onActivityPress ? () => onActivityPress(activity.id) : undefined}
            />
          ))}
        </View>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No activities planned for this day</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  dayBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
  },
  dayNumber: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 13,
  },
  headerMeta: { flex: 1 },
  date: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  stats: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  activities: {
    paddingLeft: SPACING.xs,
  },
  empty: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
});
