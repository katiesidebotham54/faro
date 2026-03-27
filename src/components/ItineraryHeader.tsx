import { View, Text, StyleSheet, TouchableOpacity, ImageBackground, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Trip } from '@/types';
import { COLORS, FONTS, SPACING } from '@/constants';
import { formatCurrency } from '@/utils';
import { useDestinationImage } from '@/hooks/useDestinationImage';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface Props {
  trip: Trip;
  activeView: 'cards' | 'map' | 'calendar';
  onViewChange: (view: 'cards' | 'map' | 'calendar') => void;
  onBack?: () => void;
  onChat?: () => void;
  onShare?: () => void;
  onUndo?: () => void;
  canUndo?: boolean;
  onPacking?: () => void;
}

const VIEWS: { key: 'cards' | 'map' | 'calendar'; label: string; icon: IoniconsName }[] = [
  { key: 'cards', label: 'Days', icon: 'list-outline' },
  { key: 'map', label: 'Map', icon: 'map-outline' },
  { key: 'calendar', label: 'Calendar', icon: 'calendar-outline' },
];

export function ItineraryHeader({
  trip, activeView, onViewChange, onBack, onChat, onShare, onUndo, canUndo, onPacking,
}: Props) {
  const imageUrl = useDestinationImage(trip.input.destination);

  const totalCost = trip.itinerary.itinerary.reduce(
    (sum, day) => sum + day.activities.reduce((s, a) => s + a.cost, 0), 0,
  );
  const days = trip.itinerary.itinerary.length;
  const activities = trip.itinerary.itinerary.reduce((s, d) => s + d.activities.length, 0);
  const isDone = trip.status === 'done';

  return (
    <View style={styles.container}>
      {/* ── Hero image ── */}
      {imageUrl ? (
        <ImageBackground source={{ uri: imageUrl }} style={styles.hero} resizeMode="cover">
          <View style={styles.heroOverlay}>
            {onBack && (
              <TouchableOpacity onPress={onBack} style={styles.heroBackBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="chevron-back" size={20} color="#fff" />
                <Text style={styles.heroBackText}>Trips</Text>
              </TouchableOpacity>
            )}
            {isDone && (
              <View style={styles.donePill}>
                <Text style={styles.donePillText}>Trip completed</Text>
              </View>
            )}
            <View style={styles.heroContent}>
              <Text style={styles.heroDestination}>{trip.input.destination}</Text>
              <Text style={styles.heroStats}>
                {days} days · {trip.input.travelers} traveler{trip.input.travelers > 1 ? 's' : ''}
                {' · '}{activities} activities
                {totalCost > 0 ? ` · est. ${formatCurrency(totalCost)}` : ''}
              </Text>
            </View>
          </View>
        </ImageBackground>
      ) : (
        /* ── Fallback: plain surface ── */
        <View style={styles.plainHeader}>
          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="chevron-back" size={20} color={COLORS.text} />
              <Text style={styles.backBtnText}>Trips</Text>
            </TouchableOpacity>
          )}
          {isDone && (
            <View style={styles.doneBanner}>
              <Text style={styles.doneBannerText}>Trip completed</Text>
            </View>
          )}
          <Text style={[styles.destination, isDone && styles.destinationDone]}>
            {trip.input.destination}
          </Text>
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
        </View>
      )}

      {/* ── Action buttons ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.actionsScroll}
        contentContainerStyle={styles.actions}
      >
        <TouchableOpacity
          style={[styles.actionBtn, !onChat && styles.actionBtnDisabled]}
          onPress={onChat}
          disabled={!onChat}
        >
          <Ionicons name="chatbubble-outline" size={14} color={!onChat ? COLORS.textMuted : COLORS.text} />
          <Text style={[styles.actionLabel, !onChat && styles.actionLabelDisabled]}>Refine</Text>
        </TouchableOpacity>
        {canUndo && (
          <TouchableOpacity style={styles.actionBtn} onPress={onUndo}>
            <Ionicons name="arrow-undo-outline" size={14} color={COLORS.text} />
            <Text style={styles.actionLabel}>Undo</Text>
          </TouchableOpacity>
        )}
        {onPacking && (
          <TouchableOpacity style={styles.actionBtn} onPress={onPacking}>
            <Ionicons name="bag-outline" size={14} color={COLORS.text} />
            <Text style={styles.actionLabel}>Pack</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.actionBtn, !onShare && styles.actionBtnDisabled]}
          onPress={onShare}
          disabled={!onShare}
        >
          <Ionicons name="share-outline" size={14} color={!onShare ? COLORS.textMuted : COLORS.text} />
          <Text style={[styles.actionLabel, !onShare && styles.actionLabelDisabled]}>Share & Export</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── View switcher ── */}
      <View style={styles.viewSwitcher}>
        {VIEWS.map(v => (
          <TouchableOpacity
            key={v.key}
            style={[styles.viewTab, activeView === v.key && styles.viewTabActive]}
            onPress={() => onViewChange(v.key)}
          >
            <Ionicons
              name={v.icon}
              size={15}
              color={activeView === v.key ? COLORS.primary : COLORS.textMuted}
            />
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  // ── Hero image ──
  hero: { height: 210, width: '100%' },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.38)',
    justifyContent: 'flex-end',
    padding: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  donePill: {
    position: 'absolute', top: SPACING.md, left: SPACING.lg,
    backgroundColor: COLORS.success + 'cc',
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5,
  },
  donePillText: { fontSize: 12, fontWeight: '700', color: '#fff', fontFamily: FONTS.bold },
  heroContent: { gap: 4 },
  heroDestination: {
    fontSize: 28, fontWeight: '800', color: '#fff',
    fontFamily: FONTS.extraBold,
    textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6,
  },
  heroStats: {
    fontSize: 13, color: 'rgba(255,255,255,0.88)', fontFamily: FONTS.medium,
    textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },

  // ── Back button (hero) ──
  heroBackBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 16,
    paddingHorizontal: 10, paddingVertical: 5, marginBottom: SPACING.sm,
  },
  heroBackText: { fontSize: 13, fontWeight: '600', color: '#fff' },

  // ── Back button (plain) ──
  backBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start',
    marginBottom: SPACING.sm,
  },
  backBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.text },

  // ── Plain fallback ──
  plainHeader: { padding: SPACING.lg, paddingBottom: SPACING.md },
  doneBanner: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.success + '18',
    borderRadius: 10, paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs,
    marginBottom: SPACING.sm, alignSelf: 'flex-start',
  },
  doneBannerText: { fontSize: 13, fontWeight: '700', color: COLORS.success },
  destination: { fontSize: 26, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.xs, fontFamily: FONTS.extraBold },
  destinationDone: { color: COLORS.textSecondary },
  stats: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  stat: { fontSize: 13, color: COLORS.textSecondary },
  dot: { fontSize: 13, color: COLORS.textMuted },

  // ── Actions ──
  actionsScroll: { paddingVertical: SPACING.md },
  actions: {
    flexDirection: 'row', gap: SPACING.sm,
    paddingHorizontal: SPACING.lg, paddingRight: SPACING.lg,
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs,
    borderRadius: 20, borderWidth: 1, borderColor: COLORS.border,
  },
  actionLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, fontFamily: FONTS.semiBold },
  actionBtnDisabled: { opacity: 0.4 },
  actionLabelDisabled: { color: COLORS.textMuted },

  // ── View switcher ──
  viewSwitcher: { flexDirection: 'row' },
  viewTab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: SPACING.sm,
    borderBottomWidth: 2, borderBottomColor: 'transparent',
  },
  viewTabActive: { borderBottomColor: COLORS.primary },
  viewLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted, fontFamily: FONTS.semiBold },
  viewLabelActive: { color: COLORS.primary },
});
