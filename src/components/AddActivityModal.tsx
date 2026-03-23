import { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Activity, ActivityCategory } from '@/types';
import { COLORS, SPACING } from '@/constants';
import { generateId, getCategoryIcon, formatTime } from '@/utils';

interface Props {
  visible: boolean;
  dayLabel: string;
  onAdd: (activity: Activity) => void;
  onClose: () => void;
}

const CATEGORIES: ActivityCategory[] = ['sightseeing', 'food', 'transport', 'accommodation', 'activity'];

const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  sightseeing: 'Sightseeing',
  food: 'Food',
  transport: 'Transport',
  accommodation: 'Stay',
  activity: 'Activity',
};

const DURATIONS = [
  { label: '30 min', value: 30 },
  { label: '1 hr', value: 60 },
  { label: '1.5 hr', value: 90 },
  { label: '2 hr', value: 120 },
  { label: '3 hr', value: 180 },
];

function makeDefaultTime(): Date {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  return d;
}

function dateToTimeStr(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const BLANK = {
  name: '',
  location: '',
  duration: 60,
  cost: '',
  description: '',
  category: 'activity' as ActivityCategory,
};

export function AddActivityModal({ visible, dayLabel, onAdd, onClose }: Props) {
  const [form, setForm] = useState(BLANK);
  const [timeDate, setTimeDate] = useState<Date>(makeDefaultTime);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const set = <K extends keyof typeof BLANK>(key: K, val: (typeof BLANK)[K]) =>
    setForm(f => ({ ...f, [key]: val }));

  const onTimeChange = (_: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowTimePicker(false);
    if (selected) setTimeDate(selected);
  };

  const handleAdd = () => {
    if (!form.name.trim()) return;
    const activity: Activity = {
      id: generateId(),
      time: dateToTimeStr(timeDate),
      name: form.name.trim(),
      description: form.description.trim(),
      location: {
        name: form.location.trim() || form.name.trim(),
        lat: 0,
        lng: 0,
      },
      duration: form.duration,
      travelMinutes: 0,
      category: form.category,
      cost: Math.max(0, parseFloat(form.cost) || 0),
    };
    onAdd(activity);
    setForm(BLANK);
    setTimeDate(makeDefaultTime());
    setShowTimePicker(false);
    onClose();
  };

  const handleClose = () => {
    setForm(BLANK);
    setTimeDate(makeDefaultTime());
    setShowTimePicker(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.pill} />
          <Text style={styles.title}>Add activity · {dayLabel}</Text>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Category */}
            <Text style={styles.label}>Type</Text>
            <View style={styles.categoryRow}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, form.category === cat && styles.catChipActive]}
                  onPress={() => set('category', cat)}
                >
                  <Text style={styles.catIcon}>{getCategoryIcon(cat)}</Text>
                  <Text style={[styles.catLabel, form.category === cat && styles.catLabelActive]}>
                    {CATEGORY_LABELS[cat]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Name */}
            <Text style={styles.label}>Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Visit Eiffel Tower"
              placeholderTextColor={COLORS.textMuted}
              value={form.name}
              onChangeText={v => set('name', v)}
            />

            {/* Time picker */}
            <Text style={styles.label}>Start time</Text>
            <TouchableOpacity
              style={styles.timeBtn}
              onPress={() => setShowTimePicker(s => !s)}
              activeOpacity={0.7}
            >
              <Text style={styles.timeBtnIcon}>🕐</Text>
              <Text style={styles.timeBtnText}>{formatTime(dateToTimeStr(timeDate))}</Text>
              <Text style={styles.timeBtnChevron}>{showTimePicker ? '▲' : '▼'}</Text>
            </TouchableOpacity>

            {showTimePicker && (
              <DateTimePicker
                value={timeDate}
                mode="time"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={onTimeChange}
                themeVariant="dark"
                style={Platform.OS === 'ios' ? styles.iosPicker : undefined}
              />
            )}

            {/* Duration */}
            <Text style={styles.label}>Duration</Text>
            <View style={styles.durationRow}>
              {DURATIONS.map(d => (
                <TouchableOpacity
                  key={d.value}
                  style={[styles.durationChip, form.duration === d.value && styles.durationChipActive]}
                  onPress={() => set('duration', d.value)}
                >
                  <Text style={[styles.durationText, form.duration === d.value && styles.durationTextActive]}>
                    {d.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Location */}
            <Text style={styles.label}>Location / Venue</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Champ de Mars, Paris"
              placeholderTextColor={COLORS.textMuted}
              value={form.location}
              onChangeText={v => set('location', v)}
            />

            {/* Cost */}
            <Text style={styles.label}>Cost per person ($)</Text>
            <TextInput
              style={styles.input}
              placeholder="0  (leave blank if free)"
              placeholderTextColor={COLORS.textMuted}
              value={form.cost}
              onChangeText={v => set('cost', v)}
              keyboardType="decimal-pad"
            />

            {/* Notes */}
            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              placeholder="Any useful tip or detail"
              placeholderTextColor={COLORS.textMuted}
              value={form.description}
              onChangeText={v => set('description', v)}
              multiline
              numberOfLines={3}
            />

            <View style={{ height: SPACING.sm }} />
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.addBtn, !form.name.trim() && styles.addBtnDisabled]}
              onPress={handleAdd}
              disabled={!form.name.trim()}
            >
              <Text style={styles.addBtnText}>Add activity</Text>
            </TouchableOpacity>
          </View>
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
    maxHeight: '88%',
  },
  pill: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.md },
  label: { fontSize: 12, color: COLORS.textMuted, marginBottom: SPACING.xs, marginTop: SPACING.md },
  input: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10, padding: SPACING.md,
    color: COLORS.text, fontSize: 15,
    borderWidth: 1, borderColor: COLORS.border,
  },
  inputMultiline: { height: 72, textAlignVertical: 'top' },

  // Category chips
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  catChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: SPACING.sm, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1,
    borderColor: COLORS.border, backgroundColor: COLORS.surfaceLight,
  },
  catChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '20' },
  catIcon: { fontSize: 14 },
  catLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  catLabelActive: { color: COLORS.primary },

  // Time picker
  timeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10, padding: SPACING.md,
    borderWidth: 1, borderColor: COLORS.border,
  },
  timeBtnIcon: { fontSize: 16 },
  timeBtnText: { flex: 1, fontSize: 16, fontWeight: '600', color: COLORS.text },
  timeBtnChevron: { fontSize: 11, color: COLORS.textMuted },
  iosPicker: { height: 130, marginTop: -8, marginBottom: -8 },

  // Duration chips
  durationRow: { flexDirection: 'row', gap: SPACING.sm, flexWrap: 'wrap' },
  durationChip: {
    paddingHorizontal: SPACING.md, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1,
    borderColor: COLORS.border, backgroundColor: COLORS.surfaceLight,
  },
  durationChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '20' },
  durationText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  durationTextActive: { color: COLORS.primary },

  // Actions
  actions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.lg },
  cancelBtn: {
    flex: 1, padding: SPACING.md, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.border, alignItems: 'center',
  },
  cancelText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 15 },
  addBtn: {
    flex: 2, padding: SPACING.md, borderRadius: 12,
    backgroundColor: COLORS.primary, alignItems: 'center',
  },
  addBtnDisabled: { opacity: 0.4 },
  addBtnText: { color: COLORS.text, fontWeight: '700', fontSize: 15 },
});
