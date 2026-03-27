import { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTripStore } from '@/store';
import { CalendarGrid } from '@/components';
import {
  buildCalendarMonths, buildDateMap,
  CalendarDay, formatTime, formatCurrency,
  getCategoryColor, getCategoryIcon,
} from '@/utils';
import { COLORS, SPACING } from '@/constants';
import { Activity } from '@/types';

export default function CalendarScreen() {
  const router = useRouter();
  const { currentTrip } = useTripStore();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const days = currentTrip?.itinerary.itinerary ?? [];
  const months = useMemo(() => buildCalendarMonths(days), [days]);
  const dateMap = useMemo(() => buildDateMap(days), [days]);

  const selectedItDay = selectedDate ? dateMap.get(selectedDate) : null;

  const handleDayPress = (day: CalendarDay) => {
    setSelectedDate(prev => (prev === day.date ? null : day.date));
  };

  if (!currentTrip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No itinerary loaded.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const tripStart = days[0]?.date ?? '';
  const tripEnd = days[days.length - 1]?.date ?? '';
  const totalActivities = days.reduce((s, d) => s + d.activities.length, 0);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.destination}>{currentTrip.input.destination}</Text>
          <Text style={styles.meta}>
            {days.length} days · {totalActivities} activities
          </Text>
        </View>
        <TouchableOpacity style={styles.cardsBtn} onPress={() => router.back()}>
          <Ionicons name="list-outline" size={13} color={COLORS.text} />
          <Text style={styles.cardsBtnText}>Cards</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#1a2035' }]} />
            <Text style={styles.legendText}>Travel day</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#2a3a6a' }]} />
            <Text style={styles.legendText}>Light</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#4F6EF7' }]} />
            <Text style={styles.legendText}>Packed</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.border, borderWidth: 1.5, borderColor: COLORS.primary }]} />
            <Text style={styles.legendText}>Today</Text>
          </View>
        </View>

        {/* Calendar months */}
        {months.map((month, i) => (
          <CalendarGrid
            key={i}
            month={month}
            selectedDate={selectedDate}
            onDayPress={handleDayPress}
          />
        ))}

        {/* Selected day panel */}
        {selectedItDay && (
          <View style={styles.dayPanel}>
            <View style={styles.dayPanelHeader}>
              <View style={styles.dayBadge}>
                <Text style={styles.dayBadgeText}>Day {selectedItDay.day}</Text>
              </View>
              <Text style={styles.dayPanelDate}>{selectedDate}</Text>
              <TouchableOpacity
                style={styles.viewDayBtn}
                onPress={() => router.push('/itinerary/view')}
              >
                <Text style={styles.viewDayBtnText}>View in cards →</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={selectedItDay.activities}
              keyExtractor={a => a.id}
              scrollEnabled={false}
              renderItem={({ item }: { item: Activity }) => {
                const color = getCategoryColor(item.category);
                return (
                  <View style={styles.activityRow}>
                    <View style={[styles.activityDot, { backgroundColor: color }]} />
                    <View style={styles.activityInfo}>
                      <Text style={styles.activityName}>{getCategoryIcon(item.category)} {item.name}</Text>
                      <Text style={styles.activityMeta}>
                        {formatTime(item.time)} · {item.duration}m
                        {item.cost > 0 ? ` · ${formatCurrency(item.cost)}` : ''}
                      </Text>
                    </View>
                  </View>
                );
              }}
              ItemSeparatorComponent={() => <View style={styles.sep} />}
            />
          </View>
        )}

        {/* Trip summary row */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{days.length}</Text>
            <Text style={styles.summaryLabel}>Days</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{totalActivities}</Text>
            <Text style={styles.summaryLabel}>Activities</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>
              {Math.round(totalActivities / days.length * 10) / 10}
            </Text>
            <Text style={styles.summaryLabel}>Avg/Day</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  destination: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  cardsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardsBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  legend: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
    flexWrap: 'wrap',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 14, height: 14, borderRadius: 4 },
  legendText: { fontSize: 12, color: COLORS.textSecondary },
  dayPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dayPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  dayBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: 12,
  },
  dayBadgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  dayPanelDate: { flex: 1, fontSize: 14, color: COLORS.textSecondary },
  viewDayBtn: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  viewDayBtnText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  activityRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm },
  activityDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  activityInfo: { flex: 1 },
  activityName: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  activityMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  sep: { height: SPACING.sm },
  summaryRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryValue: { fontSize: 24, fontWeight: '800', color: COLORS.primary },
  summaryLabel: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: 16, color: COLORS.textSecondary },
});
