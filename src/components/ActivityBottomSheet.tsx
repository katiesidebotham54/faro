import { Modal, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MapPin } from '@/utils/mapUtils';
import { COLORS, SPACING } from '@/constants';
import { formatTime, formatCurrency, getCategoryColor, getCategoryIcon } from '@/utils';

interface Props {
  pin: MapPin | null;
  onClose: () => void;
}

export function ActivityBottomSheet({ pin, onClose }: Props) {
  if (!pin) return null;
  const color = getCategoryColor(pin.category);
  const icon = getCategoryIcon(pin.category);

  return (
    <Modal visible={!!pin} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.pill} />

        <View style={styles.header}>
          <View style={[styles.iconBadge, { backgroundColor: color + '25' }]}>
            <Text style={styles.iconText}>{icon}</Text>
          </View>
          <View style={styles.headerText}>
            <Text style={styles.name}>{pin.title}</Text>
            <View style={styles.row}>
              <View style={[styles.dayDot, { backgroundColor: color }]} />
              <Text style={styles.meta}>
                Day {pin.dayNumber} · {formatTime(pin.time)} · {pin.duration}m
              </Text>
            </View>
          </View>
          {pin.cost > 0 && <Text style={styles.cost}>{formatCurrency(pin.cost)}</Text>}
        </View>

        {pin.description ? (
          <Text style={styles.description}>{pin.description}</Text>
        ) : null}

        <View style={styles.locationRow}>
          <Text style={styles.locationIcon}>📍</Text>
          <Text style={styles.locationText}>{pin.locationName}</Text>
        </View>

        <View style={styles.tags}>
          <View style={[styles.tag, { backgroundColor: color + '20' }]}>
            <Text style={[styles.tagText, { color }]}>{pin.category}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeBtnText}>Close</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  pill: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center', marginBottom: SPACING.md,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.md },
  iconBadge: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  iconText: { fontSize: 22 },
  headerText: { flex: 1 },
  name: { fontSize: 17, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dayDot: { width: 8, height: 8, borderRadius: 4 },
  meta: { fontSize: 13, color: COLORS.textSecondary },
  cost: { fontSize: 16, fontWeight: '700', color: COLORS.success },
  description: {
    fontSize: 14, color: COLORS.textSecondary, lineHeight: 21,
    marginBottom: SPACING.md,
  },
  locationRow: { flexDirection: 'row', gap: SPACING.xs, alignItems: 'center', marginBottom: SPACING.sm },
  locationIcon: { fontSize: 14 },
  locationText: { fontSize: 14, color: COLORS.textMuted, flex: 1 },
  tags: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  tag: { paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: 10 },
  tagText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  closeBtn: {
    padding: SPACING.md, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.border, alignItems: 'center',
  },
  closeBtnText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 15 },
});
