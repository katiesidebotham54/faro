import { View, Text, StyleSheet, TouchableOpacity, ImageBackground } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Trip } from '@/types';
import { COLORS, FONTS, SPACING } from '@/constants';
import { formatCurrency } from '@/utils';
import { useDestinationImage } from '@/hooks/useDestinationImage';

interface Props {
  trip: Trip;
  onOpen: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onPacking?: () => void;
}

const DEST_COLORS = [
  '#2E5C8A', '#FF6B6B', '#4ECDC4', '#1F4068',
  '#4CAF50', '#FF9800', '#26A69A', '#3A7CA5',
];
const destColor = (dest: string) => DEST_COLORS[dest.charCodeAt(0) % DEST_COLORS.length];

const relativeDate = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

const getCountdown = (startDate: string, endDate: string, status?: string) => {
  if (status === 'done') return null;
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const start = new Date(startDate); start.setHours(0, 0, 0, 0);
  const end = new Date(endDate); end.setHours(0, 0, 0, 0);
  if (now > end) return null;
  if (now >= start) return { label: 'In progress', color: COLORS.warning };
  const daysUntil = Math.round((start.getTime() - now.getTime()) / 86400000);
  if (daysUntil === 0) return { label: 'Departing today!', color: COLORS.success };
  if (daysUntil === 1) return { label: 'Departing tomorrow!', color: COLORS.success };
  if (daysUntil <= 30) return { label: `${daysUntil} days to go`, color: COLORS.primary };
  return null;
};

export function TripCard({ trip, onOpen, onDuplicate, onExport, onPacking }: Props) {
  const isDone = trip.status === 'done';
  const color = isDone ? COLORS.textMuted : destColor(trip.input.destination);
  const imageUrl = useDestinationImage(trip.input.destination);

  const totalActivities = trip.itinerary.itinerary.reduce((s, d) => s + d.activities.length, 0);
  const totalCost = trip.itinerary.itinerary.reduce(
    (s, d) => s + d.activities.reduce((ds, a) => ds + a.cost, 0), 0,
  );
  const countdown = getCountdown(trip.input.startDate, trip.input.endDate, trip.status);

  return (
    <TouchableOpacity
      style={[styles.card, isDone && styles.cardDone]}
      onPress={onOpen}
      activeOpacity={0.85}
    >
      {/* ── Hero image (or color fallback strip) ── */}
      {imageUrl ? (
        <ImageBackground source={{ uri: imageUrl }} style={styles.hero} resizeMode="cover">
          {/* Dark gradient overlay */}
          <View style={styles.heroOverlay}>
            {/* Top row — done badge */}
            {isDone && (
              <View style={styles.donePill}>
                <Ionicons name="checkmark-circle" size={13} color="#fff" />
                <Text style={styles.donePillText}>Completed</Text>
              </View>
            )}
            {/* Bottom — destination + days badge */}
            <View style={styles.heroBottom}>
              <Text style={styles.heroDestination} numberOfLines={1}>
                {trip.input.destination}
              </Text>
              <View style={[styles.daysBadge, { backgroundColor: color }]}>
                <Text style={styles.daysBadgeText}>{trip.input.days}d</Text>
              </View>
            </View>
          </View>
        </ImageBackground>
      ) : (
        /* ── Fallback: full-width color banner ── */
        <View style={[styles.heroBanner, { backgroundColor: color }]}>
          <View style={styles.heroBannerContent}>
            {isDone ? (
              <Ionicons name="checkmark-circle" size={28} color="#fff" />
            ) : (
              <Text style={styles.heroBannerInitial}>{trip.input.destination[0]?.toUpperCase() ?? '?'}</Text>
            )}
            <Text style={styles.heroBannerDest} numberOfLines={1}>{trip.input.destination.split(',')[0]}</Text>
          </View>
          <View style={[styles.daysBadge, { backgroundColor: 'rgba(0,0,0,0.25)' }]}>
            <Text style={styles.daysBadgeText}>{trip.input.days}d</Text>
          </View>
        </View>
      )}

      {/* ── Content ── */}
      <View style={styles.content}>
        {/* Destination row (only when no image — image shows it) */}
        {!imageUrl && (
          <View style={styles.topRow}>
            <Text style={[styles.destination, isDone && styles.destinationDone]} numberOfLines={1}>
              {trip.input.destination}
            </Text>
            {isDone ? (
              <View style={styles.doneBadge}><Text style={styles.doneBadgeText}>Completed</Text></View>
            ) : countdown ? (
              <View style={[styles.countdownBadge, { backgroundColor: countdown.color + '20' }]}>
                <Text style={[styles.countdownText, { color: countdown.color }]}>{countdown.label}</Text>
              </View>
            ) : (
              <Text style={styles.date}>{relativeDate(trip.createdAt)}</Text>
            )}
          </View>
        )}

        {/* When image/banner is shown, display countdown below if present */}
        {imageUrl && (countdown || isDone) && (
          <View style={styles.topRow}>
            {isDone ? null : countdown && (
              <View style={[styles.countdownBadge, { backgroundColor: countdown.color + '20' }]}>
                <Text style={[styles.countdownText, { color: countdown.color }]}>{countdown.label}</Text>
              </View>
            )}
          </View>
        )}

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
              <Ionicons name="bag-outline" size={15} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.iconBtn} onPress={onExport}>
            <Ionicons name="share-outline" size={15} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={onDuplicate}>
            <Ionicons name="copy-outline" size={15} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  cardDone: { opacity: 0.75 },

  // ── Photo hero ──
  hero: { height: 160, width: '100%' },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.32)',
    justifyContent: 'space-between',
    padding: SPACING.md,
    // bottom fade effect via two overlay layers
  },
  donePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  donePillText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  heroBottom: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
  },
  heroDestination: {
    fontSize: 22, fontWeight: '800', color: '#fff',
    fontFamily: FONTS.extraBold, flex: 1,
    textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  daysBadge: {
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, marginLeft: SPACING.sm,
  },
  daysBadgeText: { fontSize: 12, fontWeight: '800', color: '#fff' },

  // ── Full-width color banner fallback ──
  heroBanner: {
    height: 90, width: '100%',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
  },
  heroBannerContent: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flex: 1 },
  heroBannerInitial: { fontSize: 28, fontWeight: '800', color: '#fff', fontFamily: FONTS.extraBold },
  heroBannerDest: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.9)', flex: 1 },
  daysBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  daysBadgeText: { fontSize: 12, fontWeight: '800', color: '#fff' },

  // ── Content area ──
  content: { padding: SPACING.md },

  topRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 2,
  },
  destination: {
    fontSize: 17, fontWeight: '800', color: COLORS.text,
    flex: 1, marginRight: SPACING.sm, fontFamily: FONTS.extraBold,
  },
  destinationDone: { color: COLORS.textSecondary },
  date: { fontSize: 11, color: COLORS.textMuted, marginTop: 2, fontFamily: FONTS.regular },
  doneBadge: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, marginTop: 2,
    backgroundColor: COLORS.success + '20',
  },
  doneBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.success },
  countdownBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, marginBottom: 4 },
  countdownText: { fontSize: 11, fontWeight: '700' },

  dateRange: { fontSize: 12, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  statsRow: { flexDirection: 'row', gap: SPACING.lg, marginBottom: SPACING.md },
  stat: {},
  statValue: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.textMuted },

  actions: { flexDirection: 'row', gap: SPACING.xs, alignItems: 'center' },
  actionBtn: {
    backgroundColor: COLORS.primary, paddingHorizontal: SPACING.md,
    paddingVertical: 6, borderRadius: 10, flex: 1, alignItems: 'center',
  },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 13, fontFamily: FONTS.bold },
  iconBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: COLORS.surfaceLight, borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
  },
});
