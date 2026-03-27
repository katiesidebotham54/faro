import { ScrollView, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '@/constants';
import { WeatherDay, getWeatherIconName } from '@/services/weatherService';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface Props {
  weather: WeatherDay[];
  isLoading: boolean;
  tripDates: string[]; // ISO date strings for each itinerary day
}

export function WeatherStrip({ weather, isLoading, tripDates }: Props) {
  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="small" color={COLORS.textMuted} />
        <Text style={styles.loadingText}>Loading weather…</Text>
      </View>
    );
  }

  if (weather.length === 0) return null;

  // Build a lookup by date
  const byDate = Object.fromEntries(weather.map(w => [w.date, w]));

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scroll}
      style={styles.container}
    >
      {tripDates.map((date, i) => {
        const w = byDate[date];
        if (!w) return null;
        const d = new Date(date + 'T12:00:00');
        const dayLabel = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' });
        const iconName = getWeatherIconName(w.weatherCode) as IoniconsName;
        return (
          <View key={date} style={styles.card}>
            <Text style={styles.dayNum}>Day {i + 1}</Text>
            <Text style={styles.dayName}>{dayLabel}</Text>
            <Ionicons name={iconName} size={18} color={COLORS.primary} style={styles.icon} />
            <Text style={styles.temps}>{w.maxTemp}°/{w.minTemp}°</Text>
            {w.precipProbability > 20 && (
              <Text style={styles.precip}>{w.precipProbability}%</Text>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  scroll: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  loadingText: { fontSize: 12, color: COLORS.textMuted },
  card: {
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    minWidth: 62,
  },
  dayNum: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase' },
  dayName: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 2 },
  icon: { marginBottom: 2 },
  temps: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  precip: { fontSize: 10, color: '#4F6EF7', marginTop: 1 },
});
