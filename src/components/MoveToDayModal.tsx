import { Modal, View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { ItineraryDay } from '@/types';
import { COLORS, SPACING } from '@/constants';
import { formatDate } from '@/utils';

interface Props {
  visible: boolean;
  days: ItineraryDay[];
  fromDayIndex: number;
  onSelect: (toDayIndex: number) => void;
  onClose: () => void;
}

export function MoveToDayModal({ visible, days, fromDayIndex, onSelect, onClose }: Props) {
  const options = days.filter((_, i) => i !== fromDayIndex);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.pill} />
        <Text style={styles.title}>Move to day</Text>
        <FlatList
          data={options}
          keyExtractor={d => String(d.day)}
          renderItem={({ item }) => {
            const idx = days.findIndex(d => d.day === item.day);
            return (
              <TouchableOpacity style={styles.option} onPress={() => onSelect(idx)}>
                <View style={styles.dayBadge}>
                  <Text style={styles.dayNum}>Day {item.day}</Text>
                </View>
                <View>
                  <Text style={styles.dateText}>{formatDate(item.date)}</Text>
                  <Text style={styles.countText}>{item.activities.length} activities</Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
        />
        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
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
    maxHeight: '60%',
  },
  pill: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  dayBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
    minWidth: 60,
    alignItems: 'center',
  },
  dayNum: { color: COLORS.text, fontWeight: '700', fontSize: 13 },
  dateText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  countText: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  sep: { height: 1, backgroundColor: COLORS.border },
  cancelBtn: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  cancelText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 15 },
});
