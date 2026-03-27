import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FlightOption } from '@/types';
import { COLORS, SPACING } from '@/constants';
import { formatCurrency } from '@/utils';

const AIRLINE_NAMES: Record<string, string> = {
  AA: 'American Airlines', UA: 'United Airlines', DL: 'Delta',
  BA: 'British Airways', AF: 'Air France', LH: 'Lufthansa',
  EK: 'Emirates', SQ: 'Singapore Airlines', QF: 'Qantas',
  NH: 'ANA', JL: 'Japan Airlines', KE: 'Korean Air',
};

const formatFlight = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

const flightDuration = (dep: string, arr: string): string => {
  const diff = new Date(arr).getTime() - new Date(dep).getTime();
  if (isNaN(diff) || diff <= 0) return '—';
  const h = Math.floor(diff / 3600000);
  const m = Math.round((diff % 3600000) / 60000);
  return `${h}h ${m}m`;
};

interface Props {
  flight: FlightOption;
  index: number;
  isSaved?: boolean;
  onSave?: () => void;
}

export function FlightCard({ flight, index, isSaved, onSave }: Props) {
  const airline = AIRLINE_NAMES[flight.airline] ?? flight.airline;
  const duration = flightDuration(flight.departure, flight.arrival);

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        {/* Airline badge */}
        <View style={styles.airlineBadge}>
          <Text style={styles.airlineCode}>{flight.airline}</Text>
        </View>

        {/* Route */}
        <View style={styles.route}>
          <Text style={styles.time}>{formatFlight(flight.departure)}</Text>
          <View style={styles.routeLine}>
            <View style={styles.line} />
            <Text style={styles.duration}>{duration}</Text>
            <View style={styles.line} />
          </View>
          <Text style={styles.time}>{formatFlight(flight.arrival)}</Text>
        </View>

        {/* Price */}
        <View style={styles.priceBlock}>
          <Text style={styles.price}>{formatCurrency(flight.price, flight.currency)}</Text>
          <Text style={styles.priceLabel}>per person</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.airlineName}>{airline}</Text>
        <View style={styles.footerActions}>
          {onSave && (
            <TouchableOpacity style={styles.saveBtn} onPress={onSave}>
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color={isSaved ? COLORS.primary : COLORS.textMuted}
              />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.bookBtn}
            onPress={() => Linking.openURL(flight.bookingUrl)}
          >
            <Text style={styles.bookBtnText}>Search →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  airlineBadge: {
    width: 44, height: 44, borderRadius: 10,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  airlineCode: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  route: { flex: 1, alignItems: 'center', gap: 4 },
  routeLine: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '100%' },
  line: { flex: 1, height: 1, backgroundColor: COLORS.border },
  duration: { fontSize: 11, color: COLORS.textMuted, fontWeight: '500' },
  time: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  priceBlock: { alignItems: 'flex-end' },
  price: { fontSize: 18, fontWeight: '800', color: COLORS.success },
  priceLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  airlineName: { fontSize: 12, color: COLORS.textSecondary },
  footerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  saveBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
  },
  bookBtn: {
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.primary + '50',
  },
  bookBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
});
