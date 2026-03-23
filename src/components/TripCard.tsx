import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Trip } from '@/types';
import { COLORS, SPACING } from '@/constants';
import { formatCurrency } from '@/utils';

interface Props {
  trip: Trip;
  onOpen: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onPacking?: () => void;
}

const DEST_COLORS = [
  '#4F6EF7', '#FF6B6B', '#4CAF50', '#FFB347',
  '#AB47BC', '#00BCD4', '#FF5722', '#8BC34A',
];

const destColor = (dest: string) =>
  DEST_COLORS[dest.charCodeAt(0) % DEST_COLORS.length];

const COUNTRY_FLAGS: Record<string, string> = {
  'japan': '🇯🇵', 'france': '🇫🇷', 'spain': '🇪🇸', 'italy': '🇮🇹',
  'uk': '🇬🇧', 'united kingdom': '🇬🇧', 'usa': '🇺🇸', 'united states': '🇺🇸',
  'indonesia': '🇮🇩', 'thailand': '🇹🇭', 'greece': '🇬🇷', 'portugal': '🇵🇹',
  'netherlands': '🇳🇱', 'germany': '🇩🇪', 'austria': '🇦🇹', 'czech republic': '🇨🇿',
  'ireland': '🇮🇪', 'denmark': '🇩🇰', 'sweden': '🇸🇪', 'iceland': '🇮🇸',
  'norway': '🇳🇴', 'finland': '🇫🇮', 'switzerland': '🇨🇭', 'belgium': '🇧🇪',
  'mexico': '🇲🇽', 'cuba': '🇨🇺', 'brazil': '🇧🇷', 'argentina': '🇦🇷',
  'peru': '🇵🇪', 'colombia': '🇨🇴', 'chile': '🇨🇱', 'ecuador': '🇪🇨',
  'uae': '🇦🇪', 'turkey': '🇹🇷', 'egypt': '🇪🇬', 'morocco': '🇲🇦',
  'south africa': '🇿🇦', 'kenya': '🇰🇪', 'tanzania': '🇹🇿', 'ghana': '🇬🇭',
  'singapore': '🇸🇬', 'south korea': '🇰🇷', 'china': '🇨🇳', 'india': '🇮🇳',
  'australia': '🇦🇺', 'new zealand': '🇳🇿', 'maldives': '🇲🇻', 'seychelles': '🇸🇨',
  'hong kong': '🇭🇰', 'vietnam': '🇻🇳', 'cambodia': '🇰🇭', 'malaysia': '🇲🇾',
  'philippines': '🇵🇭', 'taiwan': '🇹🇼', 'israel': '🇮🇱', 'jordan': '🇯🇴',
};

const getFlag = (destination: string): string | null => {
  const lower = destination.toLowerCase();
  for (const [country, flag] of Object.entries(COUNTRY_FLAGS)) {
    if (lower.includes(country)) return flag;
  }
  return null;
};

const relativeDate = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

interface Countdown {
  label: string;
  color: string;
}

const getCountdown = (startDate: string, endDate: string, status?: string): Countdown | null => {
  if (status === 'done') return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  if (now > end) return null; // past trip
  if (now >= start) return { label: 'In progress ✈️', color: COLORS.warning };
  const daysUntil = Math.round((start.getTime() - now.getTime()) / 86400000);
  if (daysUntil === 0) return { label: 'Departing today! 🎉', color: COLORS.success };
  if (daysUntil === 1) return { label: 'Departing tomorrow!', color: COLORS.success };
  if (daysUntil <= 30) return { label: `${daysUntil} days to go`, color: COLORS.primary };
  return null;
};

export function TripCard({ trip, onOpen, onDelete, onDuplicate, onExport, onPacking }: Props) {
  const isDone = trip.status === 'done';
  const color = isDone ? COLORS.textMuted : destColor(trip.input.destination);
  const totalActivities = trip.itinerary.itinerary.reduce((s, d) => s + d.activities.length, 0);
  const totalCost = trip.itinerary.itinerary.reduce(
    (s, d) => s + d.activities.reduce((ds, a) => ds + a.cost, 0), 0,
  );
  const flag = getFlag(trip.input.destination);
  const countdown = getCountdown(trip.input.startDate, trip.input.endDate, trip.status);

  return (
    <TouchableOpacity style={[styles.card, isDone && styles.cardDone]} onPress={onOpen} activeOpacity={0.8}>
      {/* Color strip with flag or initial */}
      <View style={[styles.strip, { backgroundColor: color }]}>
        {isDone ? (
          <Text style={styles.doneCheckmark}>✓</Text>
        ) : flag ? (
          <Text style={styles.flag}>{flag}</Text>
        ) : (
          <Text style={styles.initial}>{trip.input.destination[0]?.toUpperCase() ?? '?'}</Text>
        )}
        <Text style={styles.days}>{trip.input.days}d</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={[styles.destination, isDone && styles.destinationDone]} numberOfLines={1}>{trip.input.destination}</Text>
          {isDone ? (
            <View style={styles.doneBadge}>
              <Text style={styles.doneBadgeText}>Completed</Text>
            </View>
          ) : countdown ? (
            <View style={[styles.countdownBadge, { backgroundColor: countdown.color + '20' }]}>
              <Text style={[styles.countdownText, { color: countdown.color }]}>{countdown.label}</Text>
            </View>
          ) : (
            <Text style={styles.date}>{relativeDate(trip.createdAt)}</Text>
          )}
        </View>

        <Text style={styles.dateRange}>
          {trip.input.startDate} → {trip.input.endDate}
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{totalActivities}</Text>
            <Text style={styles.statLabel}>activities</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{trip.input.travelers}</Text>
            <Text style={styles.statLabel}>traveler{trip.input.travelers > 1 ? 's' : ''}</Text>
          </View>
          {totalCost > 0 && (
            <View style={styles.stat}>
              <Text style={styles.statValue}>{formatCurrency(totalCost)}</Text>
              <Text style={styles.statLabel}>est. cost</Text>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={onOpen}>
            <Text style={styles.actionBtnText}>Open</Text>
          </TouchableOpacity>
          {onPacking && (
            <TouchableOpacity style={styles.iconBtn} onPress={onPacking}>
              <Text style={styles.iconBtnText}>🎒</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.iconBtn} onPress={onExport}>
            <Text style={styles.iconBtnText}>↗</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={onDuplicate}>
            <Text style={styles.iconBtnText}>⧉</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.iconBtn, styles.deleteBtn]} onPress={onDelete}>
            <Text style={styles.deleteBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  strip: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: SPACING.md,
  },
  initial: { fontSize: 24, fontWeight: '800', color: '#fff' },
  flag: { fontSize: 28 },
  doneCheckmark: { fontSize: 26, color: '#fff', fontWeight: '800' },
  days: { fontSize: 11, fontWeight: '700', color: '#ffffff99' },
  cardDone: { opacity: 0.75 },
  destinationDone: { color: COLORS.textSecondary },
  doneBadge: {
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 12, marginTop: 2,
    backgroundColor: COLORS.success + '20',
  },
  doneBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.success },
  content: { flex: 1, padding: SPACING.md },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 2 },
  destination: { fontSize: 17, fontWeight: '800', color: COLORS.text, flex: 1, marginRight: SPACING.sm },
  date: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  countdownBadge: {
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 12, marginTop: 2,
  },
  countdownText: { fontSize: 11, fontWeight: '700' },
  dateRange: { fontSize: 12, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  statsRow: { flexDirection: 'row', gap: SPACING.lg, marginBottom: SPACING.md },
  stat: {},
  statValue: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.textMuted },
  actions: { flexDirection: 'row', gap: SPACING.xs, alignItems: 'center' },
  actionBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  iconBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
  },
  iconBtnText: { fontSize: 15, color: COLORS.textSecondary },
  deleteBtn: { borderColor: COLORS.error + '60' },
  deleteBtnText: { fontSize: 13, color: COLORS.error },
});
