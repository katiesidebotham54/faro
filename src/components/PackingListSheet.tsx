import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity,
  ScrollView, TextInput, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trip, TripStatus, Itinerary } from '@/types';
import { WeatherDay } from '@/services/weatherService';
import { COLORS, SPACING } from '@/constants';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PackingItem { id: string; label: string }
interface PackingCategory { id: string; emoji: string; title: string; items: PackingItem[] }

// ─── Activity inference ───────────────────────────────────────────────────────

function inferActivityTags(itinerary: Itinerary): Set<string> {
  const allText = itinerary.itinerary
    .flatMap(d => d.activities)
    .flatMap(a => [a.name, a.description, a.location.name])
    .join(' ')
    .toLowerCase();

  const tags = new Set<string>();
  if (/hik|trek|trail|summit|mountain|climb/.test(allText)) tags.add('hiking');
  if (/snorkel|scuba|div|underwater|reef/.test(allText)) tags.add('diving');
  if (/cycl|bike|bicycl/.test(allText)) tags.add('cycling');
  if (/ski|snowboard|slope|piste/.test(allText)) tags.add('skiing');
  if (/beach|surf|swim|pool|ocean/.test(allText)) tags.add('beach');
  if (/safari|game drive|wildlife|national park/.test(allText)) tags.add('safari');
  if (/camp|tent/.test(allText)) tags.add('camping');
  if (/temple|mosque|church|shrine|cathedral/.test(allText)) tags.add('religious');
  if (/formal|fine dining|gala|dress code/.test(allText)) tags.add('formal');
  if (/yoga|spa|meditation|wellness/.test(allText)) tags.add('wellness');
  return tags;
}

// ─── Packing list builder ─────────────────────────────────────────────────────

function buildPackingList(trip: Trip, weather: WeatherDay[]): PackingCategory[] {
  const { input } = trip;
  const tripStyles = Array.isArray(input.travelStyle) ? input.travelStyle.map(s => s.toLowerCase()) : [];
  const tripInterests = Array.isArray(input.interests) ? input.interests.map(i => i.toLowerCase()) : [];
  const days = input.days ?? 1;
  const tags = inferActivityTags(trip.itinerary);

  // ── Weather analysis (temps in °F) ──
  const avgMaxF = weather.length > 0 ? weather.reduce((s, w) => s + w.maxTemp, 0) / weather.length : null;
  const avgMinF = weather.length > 0 ? weather.reduce((s, w) => s + w.minTemp, 0) / weather.length : null;
  const isRainy = weather.some(w => w.precipProbability > 40 || (w.weatherCode >= 51 && w.weatherCode <= 82));
  const isSnowy = weather.some(w => w.weatherCode >= 71 && w.weatherCode <= 77);
  const isVeryCold = avgMinF !== null && avgMinF < 32; // below freezing
  const isColdWeather = avgMinF !== null && avgMinF < 50 && !isVeryCold;
  const isHotWeather = avgMaxF !== null && avgMaxF > 86; // above 86°F / 30°C

  // Merge signal sources
  const isAdventure = tripStyles.some(s => s.includes('adventure') || s.includes('nature')) || tags.has('hiking');
  const isBeach = tripInterests.some(i => i.includes('beach')) || tags.has('beach');
  const isCultural = tripStyles.some(s => s.includes('cultural')) || tags.has('religious');
  const isRomantic = tripStyles.some(s => s.includes('romantic'));
  const isHiking = tags.has('hiking');
  const isDiving = tags.has('diving');
  const isCycling = tags.has('cycling');
  const isSkiing = tags.has('skiing');
  const isSafari = tags.has('safari');
  const isFormal = tags.has('formal') || tripStyles.some(s => s.includes('luxury'));
  const isWellness = tags.has('wellness') || tripInterests.some(i => i.includes('wellness'));

  const clothing: PackingItem[] = [
    { id: 'c1', label: `${Math.min(days + 1, 7)} outfits` },
    { id: 'c2', label: 'Underwear & socks' },
    { id: 'c3', label: 'Comfortable walking shoes' },
    { id: 'c4', label: 'Light jacket or cardigan' },
    { id: 'c5', label: 'Sleepwear' },
  ];
  if (isHiking) {
    clothing.push({ id: 'c6', label: 'Hiking boots (broken in)' });
    clothing.push({ id: 'c7', label: 'Moisture-wicking base layers' });
    clothing.push({ id: 'c8', label: 'Rain jacket / waterproof shell' });
    clothing.push({ id: 'c9', label: 'Hiking socks (×3)' });
  } else if (isAdventure) {
    clothing.push({ id: 'c6', label: 'Hiking boots' });
    clothing.push({ id: 'c7', label: 'Rain jacket / waterproof layer' });
  }
  if (isBeach) {
    clothing.push({ id: 'c10', label: 'Swimwear (×2)' });
    clothing.push({ id: 'c11', label: 'Flip flops / sandals' });
    clothing.push({ id: 'c12', label: 'Cover-up or beach wrap' });
  }
  if (isCultural) {
    clothing.push({ id: 'c13', label: 'Modest clothing for religious sites' });
    clothing.push({ id: 'c14', label: 'Smart casual outfit' });
  }
  if (isRomantic || isFormal) {
    clothing.push({ id: 'c15', label: 'Special evening outfit' });
  }
  if (isCycling) {
    clothing.push({ id: 'c16', label: 'Cycling shorts / padded bike pants' });
  }
  if (isSkiing) {
    clothing.push({ id: 'c17', label: 'Thermal base layers' });
    clothing.push({ id: 'c18', label: 'Ski socks (×3)' });
    clothing.push({ id: 'c19', label: 'Waterproof gloves' });
    clothing.push({ id: 'c20', label: 'Wool or fleece mid-layer' });
  }
  if (isSafari) {
    clothing.push({ id: 'c21', label: 'Neutral-toned clothing (khaki / olive)' });
    clothing.push({ id: 'c22', label: 'Long-sleeved shirts for sun & insects' });
    clothing.push({ id: 'c23', label: 'Wide-brim hat' });
  }

  // Weather-based clothing
  if (isVeryCold || isSnowy) {
    clothing.push({ id: 'cw1', label: 'Heavy winter coat' });
    clothing.push({ id: 'cw2', label: 'Thermal underwear / base layers' });
    clothing.push({ id: 'cw3', label: 'Insulated gloves' });
    clothing.push({ id: 'cw4', label: 'Warm hat / beanie' });
    clothing.push({ id: 'cw5', label: 'Thick wool socks' });
    clothing.push({ id: 'cw6', label: 'Scarf' });
    if (isSnowy) clothing.push({ id: 'cw7', label: 'Waterproof snow boots' });
  } else if (isColdWeather) {
    clothing.push({ id: 'cw1', label: 'Warm jacket or coat' });
    clothing.push({ id: 'cw2', label: 'Layering pieces (sweater / fleece)' });
    clothing.push({ id: 'cw3', label: 'Light gloves' });
  }
  if (isRainy) {
    clothing.push({ id: 'cw8', label: 'Compact umbrella' });
    clothing.push({ id: 'cw9', label: 'Waterproof jacket / raincoat' });
    clothing.push({ id: 'cw10', label: 'Waterproof shoes or shoe covers' });
  }
  if (isHotWeather) {
    clothing.push({ id: 'cw11', label: 'Sun hat / cap' });
    clothing.push({ id: 'cw12', label: 'Lightweight, breathable fabrics' });
    if (!isBeach) clothing.push({ id: 'cw13', label: 'Sandals or open shoes' });
  }

  const health: PackingItem[] = [
    { id: 'h1', label: 'Prescription medications' },
    { id: 'h2', label: 'Pain relief (paracetamol / ibuprofen)' },
    { id: 'h3', label: 'Sunscreen SPF 50+' },
    { id: 'h4', label: 'Insect repellent' },
    { id: 'h5', label: 'Hand sanitiser' },
    { id: 'h6', label: 'Plasters / blister patches' },
  ];
  if (isHiking || isAdventure) {
    health.push({ id: 'h7', label: 'Blister treatment & sports tape' });
    health.push({ id: 'h8', label: 'Electrolyte sachets' });
  }
  if (isDiving) {
    health.push({ id: 'h9', label: 'Reef-safe sunscreen' });
    health.push({ id: 'h10', label: 'Motion sickness tablets' });
  }
  if (isSafari) {
    health.push({ id: 'h11', label: 'Malaria prophylaxis (if required)' });
    health.push({ id: 'h12', label: 'Yellow fever vaccination cert' });
  }
  if (isWellness) {
    health.push({ id: 'h13', label: 'Yoga mat (or confirm hotel has one)' });
  }
  if (isHotWeather) {
    health.push({ id: 'hw1', label: 'Reusable water bottle (stay hydrated)' });
    health.push({ id: 'hw2', label: 'Cooling towel' });
  }
  if (isVeryCold || isColdWeather) {
    health.push({ id: 'hw3', label: 'Lip balm (cold & dry air)' });
    health.push({ id: 'hw4', label: 'Moisturising hand cream' });
  }

  return [
    {
      id: 'docs', emoji: '📋', title: 'Documents',
      items: [
        { id: 'd1', label: 'Passport / ID' },
        { id: 'd2', label: 'Boarding pass / tickets' },
        { id: 'd3', label: 'Travel insurance' },
        { id: 'd4', label: 'Hotel / accommodation bookings' },
        { id: 'd5', label: 'Emergency contact list' },
      ],
    },
    { id: 'clothing', emoji: '👕', title: 'Clothing', items: clothing },
    {
      id: 'tech', emoji: '🔌', title: 'Tech',
      items: [
        { id: 't1', label: 'Phone charger' },
        { id: 't2', label: 'Power bank (portable charger)' },
        { id: 't3', label: 'Universal travel adapter' },
        { id: 't4', label: 'Headphones / earbuds' },
        { id: 't5', label: 'Downloaded offline maps' },
        { id: 't6', label: 'Photos backed up before departure' },
        ...(isSafari || isAdventure ? [{ id: 't7', label: 'Action camera / GoPro' }] : []),
      ],
    },
    { id: 'health', emoji: '💊', title: 'Health', items: health },
    {
      id: 'toiletries', emoji: '🧴', title: 'Toiletries',
      items: [
        { id: 'to1', label: 'Toothbrush & toothpaste' },
        { id: 'to2', label: 'Shampoo & conditioner' },
        { id: 'to3', label: 'Deodorant' },
        { id: 'to4', label: 'Face wash & moisturiser' },
        { id: 'to5', label: 'Razor / shaving kit' },
        ...(isBeach ? [{ id: 'to6', label: 'After-sun lotion' }] : []),
      ],
    },
    {
      id: 'money', emoji: '💳', title: 'Money & Security',
      items: [
        { id: 'm1', label: 'Credit / debit cards' },
        { id: 'm2', label: 'Local cash (small bills)' },
        { id: 'm3', label: 'Travel card / transport card' },
        { id: 'm4', label: 'Digital copies of important docs' },
        { id: 'm5', label: 'Emergency cash stash' },
      ],
    },
  ];
}

// ─── Storage ──────────────────────────────────────────────────────────────────

const storageKey = (tripId: string) => `@faro/packing/${tripId}`;

interface CheckedState {
  checked: Record<string, boolean>;
  labels: Record<string, string>;   // label overrides for curated items
  custom: Array<{ id: string; label: string }>;
  deleted?: string[];               // curated item IDs that have been deleted
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  visible: boolean;
  trip: Trip;
  weather?: WeatherDay[];
  onClose: () => void;
  onMarkDone: () => void;
  onMarkConfirmed: () => void;
}

export function PackingListSheet({ visible, trip, weather = [], onClose, onMarkDone, onMarkConfirmed }: Props) {
  const categories = buildPackingList(trip, weather);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState<Array<{ id: string; label: string }>>([]);
  const [deleted, setDeleted] = useState<string[]>([]);
  const [newItem, setNewItem] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const editInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (!visible) return;
    AsyncStorage.getItem(storageKey(trip.id)).then(raw => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as CheckedState;
        setChecked(parsed.checked ?? {});
        setLabels(parsed.labels ?? {});
        setCustom(parsed.custom ?? []);
        setDeleted(parsed.deleted ?? []);
      } catch { /* ignore */ }
    });
  }, [visible, trip.id]);

  const persist = useCallback(
    (
      c: Record<string, boolean>,
      l: Record<string, string>,
      cu: Array<{ id: string; label: string }>,
      del: string[],
    ) => {
      const data: CheckedState = { checked: c, labels: l, custom: cu, deleted: del };
      AsyncStorage.setItem(storageKey(trip.id), JSON.stringify(data));
    },
    [trip.id],
  );

  const toggle = (id: string) => {
    if (editingId === id) return; // don't toggle while editing
    const updated = { ...checked, [id]: !checked[id] };
    setChecked(updated);
    persist(updated, labels, custom, deleted);
  };

  // Edit curated item label
  const startEdit = (id: string, currentLabel: string) => {
    setEditingId(id);
    setEditingText(labels[id] ?? currentLabel);
    setTimeout(() => editInputRef.current?.focus(), 50);
  };

  const commitEdit = (id: string) => {
    const trimmed = editingText.trim();
    const updated = trimmed ? { ...labels, [id]: trimmed } : { ...labels };
    if (!trimmed) delete updated[id]; // revert to default if cleared
    setLabels(updated);
    setEditingId(null);
    persist(checked, updated, custom, deleted);
  };

  // Edit custom item label inline
  const startEditCustom = (id: string, currentLabel: string) => {
    setEditingId(id);
    setEditingText(currentLabel);
    setTimeout(() => editInputRef.current?.focus(), 50);
  };

  const commitEditCustom = (id: string) => {
    const trimmed = editingText.trim();
    const updatedCustom = custom.map(i =>
      i.id === id ? { ...i, label: trimmed || i.label } : i,
    );
    setCustom(updatedCustom);
    setEditingId(null);
    persist(checked, labels, updatedCustom, deleted);
  };

  const addCustom = () => {
    if (!newItem.trim()) return;
    const item = { id: `custom-${Date.now()}`, label: newItem.trim() };
    const updatedCustom = [...custom, item];
    setCustom(updatedCustom);
    setNewItem('');
    persist(checked, labels, updatedCustom, deleted);
  };

  const removeCustom = (id: string) => {
    const updatedCustom = custom.filter(i => i.id !== id);
    setCustom(updatedCustom);
    const updatedChecked = { ...checked };
    delete updatedChecked[id];
    setChecked(updatedChecked);
    persist(updatedChecked, labels, updatedCustom, deleted);
  };

  const removeCurated = (id: string) => {
    const updatedDeleted = [...deleted, id];
    setDeleted(updatedDeleted);
    const updatedChecked = { ...checked };
    delete updatedChecked[id];
    setChecked(updatedChecked);
    persist(updatedChecked, labels, custom, updatedDeleted);
  };

  const deletedSet = new Set(deleted);
  const allItems = categories.flatMap(c => c.items).filter(i => !deletedSet.has(i.id)).concat(custom);
  const checkedCount = allItems.filter(i => checked[i.id]).length;
  const progress = allItems.length > 0 ? checkedCount / allItems.length : 0;
  const status = trip.status ?? 'planning';

  const renderItem = (
    item: PackingItem,
    isCustom = false,
    onRemove?: (id: string) => void,
  ) => {
    const displayLabel = isCustom ? item.label : (labels[item.id] ?? item.label);
    const isEditing = editingId === item.id;
    const isChecked = !!checked[item.id];
    const commitFn = isCustom
      ? () => commitEditCustom(item.id)
      : () => commitEdit(item.id);
    const handleRemove = isCustom
      ? () => onRemove?.(item.id)
      : () => removeCurated(item.id);

    return (
      <View key={item.id} style={styles.itemRow}>
        <TouchableOpacity onPress={() => toggle(item.id)} style={styles.checkboxWrap}>
          <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
            {isChecked && <Text style={styles.checkmark}>✓</Text>}
          </View>
        </TouchableOpacity>

        {isEditing ? (
          <TextInput
            ref={editInputRef}
            style={styles.editInput}
            value={editingText}
            onChangeText={setEditingText}
            onBlur={commitFn}
            onSubmitEditing={commitFn}
            returnKeyType="done"
            selectTextOnFocus
          />
        ) : (
          <TouchableOpacity style={styles.labelWrap} onLongPress={() =>
            isCustom ? startEditCustom(item.id, displayLabel) : startEdit(item.id, displayLabel)
          }>
            <Text style={[styles.itemLabel, isChecked && styles.itemLabelChecked]} numberOfLines={2}>
              {displayLabel}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={handleRemove}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
          style={styles.removeBtn}
        >
          <Text style={styles.removeIcon}>✕</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.pill} />

          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Packing list</Text>
              <Text style={styles.subtitle}>{trip.input.destination} · {trip.input.days} days</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` as any }]} />
          </View>
          <Text style={styles.progressLabel}>
            {checkedCount} / {allItems.length} packed · long-press to rename · ✕ to remove
          </Text>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {categories.map(cat => {
              const visibleItems = cat.items.filter(i => !deletedSet.has(i.id));
              if (visibleItems.length === 0) return null;
              return (
                <View key={cat.id} style={styles.category}>
                  <Text style={styles.categoryTitle}>{cat.title}</Text>
                  {visibleItems.map(item => renderItem(item, false))}
                </View>
              );
            })}

            {/* Custom items */}
            {custom.length > 0 && (
              <View style={styles.category}>
                <Text style={styles.categoryTitle}>My extras</Text>
                {custom.map(item => renderItem(item, true, removeCustom))}
              </View>
            )}

            <View style={styles.addRow}>
              <TextInput
                style={styles.addInput}
                placeholder="Add item…"
                placeholderTextColor={COLORS.textMuted}
                value={newItem}
                onChangeText={setNewItem}
                onSubmitEditing={addCustom}
                returnKeyType="done"
              />
              <TouchableOpacity
                style={[styles.addBtn, !newItem.trim() && styles.addBtnDisabled]}
                onPress={addCustom}
                disabled={!newItem.trim()}
              >
                <Text style={styles.addBtnText}>Add</Text>
              </TouchableOpacity>
            </View>

            {/* Trip status */}
            <View style={styles.statusSection}>
              <Text style={styles.statusTitle}>Trip status</Text>
              <View style={styles.statusRow}>
                {status !== 'confirmed' && status !== 'done' && (
                  <TouchableOpacity style={styles.statusBtn} onPress={onMarkConfirmed}>
                    <Text style={styles.statusBtnText}>Mark as confirmed</Text>
                  </TouchableOpacity>
                )}
                {status !== 'done' && (
                  <TouchableOpacity
                    style={[styles.statusBtn, styles.doneBtn]}
                    onPress={() =>
                      Alert.alert(
                        'Mark as done?',
                        'This will archive the trip.',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Mark done', onPress: onMarkDone },
                        ],
                      )
                    }
                  >
                    <Text style={styles.doneBtnText}>Mark trip as done</Text>
                  </TouchableOpacity>
                )}
                {status === 'done' && (
                  <View style={styles.doneTag}>
                    <Text style={styles.doneTagText}>Trip completed</Text>
                  </View>
                )}
              </View>
            </View>

            <View style={{ height: SPACING.xxl }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#00000080' },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.lg,
    maxHeight: '90%',
  },
  pill: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: SPACING.sm },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  closeBtn: { fontSize: 16, color: COLORS.textMuted, padding: 4 },
  progressBar: {
    height: 6, backgroundColor: COLORS.border, borderRadius: 3,
    marginBottom: SPACING.xs, overflow: 'hidden',
  },
  progressFill: { height: 6, backgroundColor: COLORS.success, borderRadius: 3 },
  progressLabel: { fontSize: 11, color: COLORS.textMuted, marginBottom: SPACING.md },
  category: { marginBottom: SPACING.lg },
  categoryTitle: {
    fontSize: 12, fontWeight: '700', color: COLORS.textSecondary,
    marginBottom: SPACING.sm, textTransform: 'uppercase', letterSpacing: 0.6,
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: SPACING.sm },
  checkboxWrap: { padding: 2 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6,
    borderWidth: 2, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  checkmark: { fontSize: 13, color: '#fff', fontWeight: '700' },
  labelWrap: { flex: 1 },
  itemLabel: { fontSize: 15, color: COLORS.text },
  itemLabelChecked: { color: COLORS.textMuted, textDecorationLine: 'line-through' },
  editInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  removeBtn: { padding: 4 },
  removeIcon: { fontSize: 12, color: COLORS.textMuted },
  addRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg },
  addInput: {
    flex: 1, backgroundColor: COLORS.surfaceLight,
    borderRadius: 10, padding: SPACING.sm,
    color: COLORS.text, fontSize: 15,
    borderWidth: 1, borderColor: COLORS.border,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    borderRadius: 10, justifyContent: 'center',
  },
  addBtnDisabled: { opacity: 0.4 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  statusSection: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACING.lg },
  statusTitle: { fontSize: 12, color: COLORS.textMuted, marginBottom: SPACING.sm },
  statusRow: { gap: SPACING.sm },
  statusBtn: {
    padding: SPACING.md, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
  },
  statusBtnText: { color: COLORS.text, fontWeight: '600', fontSize: 14, textAlign: 'center' },
  doneBtn: { borderColor: COLORS.success + '60' },
  doneBtnText: { color: COLORS.success, fontWeight: '600', fontSize: 14, textAlign: 'center' },
  doneTag: {
    padding: SPACING.md, borderRadius: 12,
    backgroundColor: COLORS.success + '15',
    borderWidth: 1, borderColor: COLORS.success + '40',
    alignItems: 'center',
  },
  doneTagText: { color: COLORS.success, fontWeight: '700', fontSize: 14 },
});
