import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal,
  Platform, ActionSheetIOS, Alert, Linking,
} from 'react-native';
import DraggableFlatList, { RenderItemParams, ScaleDecorator } from 'react-native-draggable-flatlist';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Activity, ItineraryDay, TransportMode } from '@/types';
import { COLORS, SPACING } from '@/constants';
import { formatDate, formatCurrency, formatTime, getCategoryColor, getCategoryIcon } from '@/utils';

interface Props {
  day: ItineraryDay;
  dayIndex: number;
  totalDays: number;
  onReorder: (dayIndex: number, from: number, to: number) => void;
  onMoveToDay: (activityId: string, fromDayIndex: number) => void;
  onDelete: (activityId: string, dayIndex: number) => void;
  onAdd: (dayIndex: number) => void;
}

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

// ─── Transport ─────────────────────────────────────────────────────────────────

const TRANSPORT_MODES: { mode: TransportMode; label: string; icon: IoniconsName; dirflg: string }[] = [
  { mode: 'walk',    label: 'Walk',         icon: 'walk-outline',   dirflg: 'w' },
  { mode: 'transit', label: 'Subway/Metro', icon: 'subway-outline', dirflg: 'r' },
  { mode: 'bus',     label: 'Bus',          icon: 'bus-outline',    dirflg: 'r' },
  { mode: 'drive',   label: 'Drive/Uber',   icon: 'car-outline',    dirflg: 'd' },
];

function travelLabel(minutes: number, mode: TransportMode): string {
  const modeStr = mode === 'walk' ? 'walk' : mode === 'transit' ? 'subway' : mode === 'bus' ? 'bus' : 'drive';
  return `${minutes} min · ${modeStr}`;
}

function pickTransportMode(onSelect: (m: TransportMode) => void) {
  const options = TRANSPORT_MODES.map(m => m.label);
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { title: 'Travel by', options: [...options, 'Cancel'], cancelButtonIndex: options.length },
      idx => { if (idx < options.length) onSelect(TRANSPORT_MODES[idx].mode); },
    );
  } else {
    Alert.alert('Travel by', undefined,
      [...TRANSPORT_MODES.map(m => ({ text: m.label, onPress: () => onSelect(m.mode) })),
       { text: 'Cancel', style: 'cancel' }],
    );
  }
}

function openDirections(from: Activity, to: Activity, mode: TransportMode) {
  const modeInfo = TRANSPORT_MODES.find(m => m.mode === mode)!;
  const saddr = from.location.lat && from.location.lng
    ? `${from.location.lat},${from.location.lng}`
    : encodeURIComponent(from.location.name);
  const daddr = to.location.lat && to.location.lng
    ? `${to.location.lat},${to.location.lng}`
    : encodeURIComponent(to.location.name);
  Linking.openURL(`https://maps.google.com/maps?saddr=${saddr}&daddr=${daddr}&dirflg=${modeInfo.dirflg}`);
}

// ─── Context menu ─────────────────────────────────────────────────────────────

function openReservation(item: Activity) {
  const name = encodeURIComponent(item.location.name || item.name);
  Linking.openURL(`https://www.opentable.com/s?term=${name}`).catch(() =>
    Linking.openURL(`https://maps.google.com/?q=${name}`),
  );
}

function openMaps(item: Activity) {
  const q = item.location.lat && item.location.lng
    ? `${item.location.lat},${item.location.lng}`
    : encodeURIComponent(item.location.name || item.name);
  Linking.openURL(`https://maps.google.com/?q=${q}`);
}

function openTripAdvisor(item: Activity) {
  const q = encodeURIComponent(item.name);
  Linking.openURL(`https://www.tripadvisor.com/Search?q=${q}`);
}

function showActivityMenu(
  item: Activity,
  dayIndex: number,
  totalDays: number,
  onDelete: (id: string, di: number) => void,
  onMoveToDay: (id: string, di: number) => void,
) {
  const isFood = item.category === 'food';
  const canMove = totalDays > 1;

  if (Platform.OS === 'ios') {
    const options: string[] = [];
    if (isFood) options.push('Reserve a table');
    if (canMove) options.push('Move to another day');
    options.push('Delete activity');
    options.push('Cancel');
    ActionSheetIOS.showActionSheetWithOptions(
      { title: item.name, options, cancelButtonIndex: options.length - 1, destructiveButtonIndex: options.indexOf('Delete activity') },
      idx => {
        const action = options[idx];
        if (action === 'Reserve a table') openReservation(item);
        if (action === 'Move to another day') onMoveToDay(item.id, dayIndex);
        if (action === 'Delete activity') onDelete(item.id, dayIndex);
      },
    );
  } else {
    const buttons: any[] = [];
    if (isFood) buttons.push({ text: 'Reserve a table', onPress: () => openReservation(item) });
    if (canMove) buttons.push({ text: 'Move to another day', onPress: () => onMoveToDay(item.id, dayIndex) });
    buttons.push({ text: 'Delete', style: 'destructive', onPress: () => onDelete(item.id, dayIndex) });
    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert(item.name, item.location.name, buttons);
  }
}

// ─── Activity item ─────────────────────────────────────────────────────────────

function DraggableActivityItem({
  item, drag, isActive, getIndex, dayIndex, totalDays,
  onMoveToDay, onDelete, transportMode, onTransportChange, previousActivity,
}: RenderItemParams<Activity> & {
  dayIndex: number;
  totalDays: number;
  onMoveToDay: (activityId: string, fromDayIndex: number) => void;
  onDelete: (activityId: string, dayIndex: number) => void;
  transportMode: TransportMode;
  onTransportChange: (mode: TransportMode) => void;
  previousActivity?: Activity;
}) {
  const [showDetail, setShowDetail] = useState(false);
  const color = getCategoryColor(item.category);
  const icon = getCategoryIcon(item.category);
  const index = getIndex();
  const showTravel = typeof index === 'number' && index > 0 && item.travelMinutes > 0;
  const modeInfo = TRANSPORT_MODES.find(m => m.mode === transportMode) ?? TRANSPORT_MODES[0];
  const canNavigate = transportMode !== 'walk' && !!previousActivity;

  return (
    <>
      <ScaleDecorator activeScale={1.02}>
        {/* Travel time separator */}
        {showTravel && (
          <View style={styles.travelRow}>
            <View style={styles.travelLine} />
            <TouchableOpacity
              style={styles.travelPill}
              onPress={() => pickTransportMode(onTransportChange)}
              activeOpacity={0.7}
            >
              <Ionicons name={modeInfo.icon} size={11} color={COLORS.textMuted} />
              <Text style={styles.travelLabel}>{travelLabel(item.travelMinutes, transportMode)}</Text>
            </TouchableOpacity>
            {canNavigate && previousActivity && (
              <TouchableOpacity
                onPress={() => openDirections(previousActivity, item, transportMode)}
                style={styles.directionsBtn}
              >
                <Ionicons name="navigate-outline" size={13} color={COLORS.primary} />
              </TouchableOpacity>
            )}
            <View style={styles.travelLine} />
          </View>
        )}

        {/* Card */}
        <TouchableOpacity
          style={[styles.card, isActive && styles.cardActive]}
          onPress={() => setShowDetail(true)}
          onLongPress={() => {
            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            drag();
          }}
          delayLongPress={250}
          activeOpacity={0.85}
        >
          <View style={[styles.accent, { backgroundColor: color }]} />

          <View style={styles.cardBody}>
            <View style={styles.nameRow}>
              <Text style={styles.categoryIcon}>{icon}</Text>
              <Text style={styles.activityName} numberOfLines={1}>{item.name}</Text>
              <TouchableOpacity
                onPress={() => showActivityMenu(item, dayIndex, totalDays, onDelete, onMoveToDay)}
                hitSlop={{ top: 12, bottom: 12, left: 10, right: 4 }}
                style={styles.menuBtn}
              >
                <Ionicons name="ellipsis-horizontal" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.location} numberOfLines={1}>{item.location.name}</Text>

            <View style={styles.chipsRow}>
              <View style={styles.chip}>
                <Text style={styles.chipText}>{formatTime(item.time)}</Text>
              </View>
              <View style={styles.chip}>
                <Text style={styles.chipText}>{item.duration} min</Text>
              </View>
              {item.cost > 0 && (
                <View style={styles.chip}>
                  <Text style={styles.chipText}>{formatCurrency(item.cost)}</Text>
                </View>
              )}
              {item.cost === 0 && (
                <View style={[styles.chip, styles.chipFree]}>
                  <Text style={[styles.chipText, styles.chipFreeText]}>Free</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.handle}>
            <Ionicons name="reorder-three-outline" size={18} color={COLORS.border} />
          </View>
        </TouchableOpacity>
      </ScaleDecorator>

      {/* Activity detail modal */}
      <Modal visible={showDetail} transparent animationType="slide" onRequestClose={() => setShowDetail(false)}>
        <TouchableOpacity style={styles.detailBackdrop} activeOpacity={1} onPress={() => setShowDetail(false)} />
        <View style={styles.detailSheet}>
          <View style={styles.detailPill} />

          <View style={[styles.detailBanner, { backgroundColor: color + '18' }]}>
            <Text style={styles.detailBannerIcon}>{icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.detailCategory, { color }]}>{item.category}</Text>
              <Text style={styles.detailTitle} numberOfLines={2}>{item.name}</Text>
            </View>
            <TouchableOpacity onPress={() => setShowDetail(false)} style={styles.detailClose}>
              <Ionicons name="close" size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          {!!item.description && (
            <Text style={styles.detailDesc}>{item.description}</Text>
          )}

          <View style={styles.detailMeta}>
            <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.detailLocation}>{item.location.name}</Text>
          </View>

          <View style={styles.detailChips}>
            <View style={styles.chip}><Text style={styles.chipText}>{formatTime(item.time)}</Text></View>
            <View style={styles.chip}><Text style={styles.chipText}>{item.duration} min</Text></View>
            {item.cost > 0 && (
              <View style={styles.chip}><Text style={styles.chipText}>{formatCurrency(item.cost)}</Text></View>
            )}
            {item.cost === 0 && (
              <View style={[styles.chip, styles.chipFree]}>
                <Text style={[styles.chipText, styles.chipFreeText]}>Free</Text>
              </View>
            )}
          </View>

          {/* Action links */}
          <View style={styles.detailActions}>
            <TouchableOpacity style={styles.detailActionBtn} onPress={() => { setShowDetail(false); openMaps(item); }}>
              <Ionicons name="map-outline" size={15} color={COLORS.primary} />
              <Text style={styles.detailActionText}>Open in Maps</Text>
            </TouchableOpacity>

            {(item.category === 'sightseeing' || item.category === 'activity') && (
              <TouchableOpacity style={styles.detailActionBtn} onPress={() => { setShowDetail(false); openTripAdvisor(item); }}>
                <Ionicons name="star-outline" size={15} color={COLORS.primary} />
                <Text style={styles.detailActionText}>Search TripAdvisor</Text>
              </TouchableOpacity>
            )}

            {item.category === 'food' && (
              <TouchableOpacity style={styles.detailActionBtn} onPress={() => { setShowDetail(false); openReservation(item); }}>
                <Ionicons name="restaurant-outline" size={15} color={COLORS.primary} />
                <Text style={styles.detailActionText}>Reserve a table</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

// ─── Day card ──────────────────────────────────────────────────────────────────

export function DraggableDayCard({ day, dayIndex, totalDays, onReorder, onMoveToDay, onDelete, onAdd }: Props) {
  const totalCost = day.activities.reduce((s, a) => s + a.cost, 0);
  const [transportModes, setTransportModes] = useState<Record<string, TransportMode>>({});

  const handleTransportChange = useCallback((activityId: string, mode: TransportMode) => {
    setTransportModes(prev => ({ ...prev, [activityId]: mode }));
  }, []);

  const renderItem = useCallback(
    (params: RenderItemParams<Activity>) => {
      const index = params.getIndex() ?? 0;
      const prevActivity = index > 0 ? day.activities[index - 1] : undefined;
      return (
        <DraggableActivityItem
          {...params}
          dayIndex={dayIndex}
          totalDays={totalDays}
          onMoveToDay={onMoveToDay}
          onDelete={onDelete}
          transportMode={transportModes[params.item.id] ?? 'walk'}
          onTransportChange={(mode) => handleTransportChange(params.item.id, mode)}
          previousActivity={prevActivity}
        />
      );
    },
    [day.activities, dayIndex, totalDays, onMoveToDay, onDelete, transportModes, handleTransportChange],
  );

  const onDragEnd = useCallback(
    ({ from, to }: { from: number; to: number }) => {
      if (from === to) return;
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onReorder(dayIndex, from, to);
    },
    [dayIndex, onReorder],
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.dayBadge}>
          <Text style={styles.dayNumber}>Day {day.day}</Text>
        </View>
        <View style={styles.headerMeta}>
          <Text style={styles.date}>{formatDate(day.date)}</Text>
          <Text style={styles.stats}>
            {day.activities.length} activities
            {totalCost > 0 ? ` · est. ${formatCurrency(totalCost)}` : ''}
          </Text>
        </View>
      </View>

      {day.activities.length > 0 ? (
        <DraggableFlatList
          data={day.activities}
          keyExtractor={a => a.id}
          renderItem={renderItem}
          onDragEnd={onDragEnd}
          scrollEnabled={false}
          activationDistance={10}
        />
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No activities</Text>
        </View>
      )}

      <TouchableOpacity style={styles.addBtn} onPress={() => onAdd(dayIndex)}>
        <Ionicons name="add" size={14} color={COLORS.primary} />
        <Text style={styles.addBtnText}>Add activity</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { marginBottom: SPACING.xl },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  dayBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
  },
  dayNumber: { color: COLORS.text, fontWeight: '700', fontSize: 13 },
  headerMeta: { flex: 1 },
  date: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  stats: { fontSize: 11, color: COLORS.textMuted, marginTop: 1 },

  // Travel separator
  travelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
    marginTop: -2,
    paddingHorizontal: 2,
  },
  travelLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  travelPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  travelLabel: { fontSize: 11, color: COLORS.textMuted },
  directionsBtn: { padding: 2 },

  // Card
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
    overflow: 'hidden',
  },
  cardActive: {
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  accent: { width: 4 },
  cardBody: { flex: 1, paddingVertical: SPACING.sm, paddingHorizontal: 12 },

  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  categoryIcon: { fontSize: 14, lineHeight: 18 },
  activityName: { flex: 1, fontSize: 14, fontWeight: '700', color: COLORS.text },
  menuBtn: { paddingHorizontal: 4 },

  location: { fontSize: 11, color: COLORS.textMuted, marginBottom: SPACING.sm },

  chipsRow: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
  chip: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipText: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  chipFree: { borderColor: COLORS.success + '40', backgroundColor: COLORS.success + '10' },
  chipFreeText: { color: COLORS.success },

  handle: {
    justifyContent: 'center',
    paddingHorizontal: SPACING.sm,
  },

  empty: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    marginBottom: SPACING.sm,
  },
  emptyText: { color: COLORS.textMuted, fontSize: 13 },

  addBtn: {
    paddingVertical: SPACING.sm,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  addBtnText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },

  // Detail modal
  detailBackdrop: { flex: 1, backgroundColor: '#00000070' },
  detailSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  detailPill: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  detailBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  detailBannerIcon: { fontSize: 28 },
  detailCategory: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  detailTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  detailClose: { padding: 4 },
  detailDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 21,
    marginBottom: SPACING.md,
  },
  detailMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: SPACING.md,
  },
  detailLocation: { fontSize: 13, color: COLORS.textMuted, flex: 1 },
  detailChips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: SPACING.md },

  // Action links
  detailActions: { gap: SPACING.xs },
  detailActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
  },
  detailActionText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
});
