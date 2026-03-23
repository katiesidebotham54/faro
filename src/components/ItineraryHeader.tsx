import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Trip } from '@/types';
import { COLORS, SPACING } from '@/constants';
import { formatCurrency } from '@/utils';

interface Props {
  trip: Trip;
  activeView: 'cards' | 'map' | 'calendar';
  onViewChange: (view: 'cards' | 'map' | 'calendar') => void;
  onChat?: () => void;
  onShare?: () => void;
  onUndo?: () => void;
  canUndo?: boolean;
  onPacking?: () => void;
}

const VIEWS: { key: 'cards' | 'map' | 'calendar'; label: string; icon: string }[] = [
  { key: 'cards', label: 'Days', icon: '📋' },
  { key: 'map', label: 'Map', icon: '🗺️' },
  { key: 'calendar', label: 'Calendar', icon: '📅' },
];

export function ItineraryHeader({ trip, activeView, onViewChange, onChat, onShare, onUndo, canUndo, onPacking }: Props) {
  const totalCost = trip.itinerary.itinerary.reduce(
    (sum, day) => sum + day.activities.reduce((s, a) => s + a.cost, 0),
    0,
  );
  const days = trip.itinerary.itinerary.length;
  const activities = trip.itinerary.itinerary.reduce((s, d) => s + d.activities.length, 0);

  const isDone = trip.status === 'done';

  return (
    <View style={styles.container}>
      {/* Done banner */}
      {isDone && (
        <View style={styles.doneBanner}>
          <Text style={styles.doneBannerText}>Trip completed</Text>
        </View>
      )}
      {/* Trip info */}
      <Text style={[styles.destination, isDone && styles.destinationDone]}>{trip.input.destination}</Text>
      <View style={styles.stats}>
        <Text style={styles.stat}>{days} days</Text>
        <Text style={styles.dot}>·</Text>
        <Text style={styles.stat}>{trip.input.travelers} traveler{trip.input.travelers > 1 ? 's' : ''}</Text>
        <Text style={styles.dot}>·</Text>
        <Text style={styles.stat}>{activities} activities</Text>
        {totalCost > 0 && (
          <>
            <Text style={styles.dot}>·</Text>
            <Text style={styles.stat}>est. {formatCurrency(totalCost)}</Text>
          </>
        )}
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, !onChat && styles.actionBtnDisabled]}
          onPress={onChat}
          disabled={!onChat}
        >
          <Text style={styles.actionIcon}>💬</Text>
          <Text style={[styles.actionLabel, !onChat && styles.actionLabelDisabled]}>Refine</Text>
        </TouchableOpacity>
        {canUndo && (
          <TouchableOpacity style={styles.actionBtn} onPress={onUndo}>
            <Text style={styles.actionIcon}>↩</Text>
            <Text style={styles.actionLabel}>Undo</Text>
          </TouchableOpacity>
        )}
        {onPacking && (
          <TouchableOpacity style={styles.actionBtn} onPress={onPacking}>
            <Text style={styles.actionIcon}>🎒</Text>
            <Text style={styles.actionLabel}>Pack</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.actionBtn, !onShare && styles.actionBtnDisabled]}
          onPress={onShare}
          disabled={!onShare}
        >
          <Text style={styles.actionIcon}>↗</Text>
          <Text style={[styles.actionLabel, !onShare && styles.actionLabelDisabled]}>Share</Text>
        </TouchableOpacity>
      </View>

      {/* View switcher */}
      <View style={styles.viewSwitcher}>
        {VIEWS.map(v => (
          <TouchableOpacity
            key={v.key}
            style={[styles.viewTab, activeView === v.key && styles.viewTabActive]}
            onPress={() => onViewChange(v.key)}
          >
            <Text style={styles.viewIcon}>{v.icon}</Text>
            <Text style={[styles.viewLabel, activeView === v.key && styles.viewLabelActive]}>
              {v.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    paddingBottom: 0,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success + '18',
    borderRadius: 10,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.sm,
    alignSelf: 'flex-start',
    gap: 6,
  },
  doneBannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.success,
  },
  destination: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  destinationDone: { color: COLORS.textSecondary },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: SPACING.md,
  },
  stat: { fontSize: 13, color: COLORS.textSecondary },
  dot: { fontSize: 13, color: COLORS.textMuted },
  actions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionIcon: { fontSize: 14 },
  actionLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  actionBtnDisabled: { opacity: 0.4 },
  actionLabelDisabled: { color: COLORS.textMuted },
  viewSwitcher: {
    flexDirection: 'row',
  },
  viewTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  viewTabActive: {
    borderBottomColor: COLORS.primary,
  },
  viewIcon: { fontSize: 14 },
  viewLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted },
  viewLabelActive: { color: COLORS.primary },
});
