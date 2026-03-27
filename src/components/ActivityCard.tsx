import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Activity } from '@/types';
import { COLORS, FONTS, SPACING } from '@/constants';
import { formatTime, formatCurrency, getCategoryColor, getCategoryIcon } from '@/utils';
import { useActivityImage } from '@/hooks/useDestinationImage';
import { useTripStore } from '@/store';

interface Props {
  activity: Activity;
  onPress?: () => void;
  isLast?: boolean;
}

export function ActivityCard({ activity, onPress, isLast }: Props) {
  const color = getCategoryColor(activity.category);
  const icon = getCategoryIcon(activity.category);

  // Pull destination from current trip for image search context
  const { currentTrip } = useTripStore();
  const destination = currentTrip?.input.destination ?? activity.location.name;
  const imageUrl = useActivityImage(activity.name, destination);

  return (
    <View style={styles.wrapper}>
      {/* Timeline spine */}
      <View style={styles.timeline}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        {!isLast && <View style={[styles.line, { backgroundColor: color + '40' }]} />}
      </View>

      {/* Card */}
      <TouchableOpacity
        style={styles.card}
        onPress={onPress}
        activeOpacity={onPress ? 0.7 : 1}
      >
        {/* Header row */}
        <View style={styles.header}>
          {/* Icon / photo badge */}
          <View style={[styles.badgeWrap, { backgroundColor: color + '20' }]}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.badgeImage} resizeMode="cover" />
            ) : (
              <Text style={styles.iconText}>{icon}</Text>
            )}
          </View>

          <View style={styles.headerText}>
            <Text style={styles.name} numberOfLines={1}>{activity.name}</Text>
            <Text style={styles.time}>{formatTime(activity.time)}</Text>
          </View>

          <View style={styles.meta}>
            {activity.cost > 0 && (
              <Text style={styles.cost}>{formatCurrency(activity.cost)}</Text>
            )}
            <View style={[styles.categoryBadge, { backgroundColor: color + '20' }]}>
              <Text style={[styles.categoryText, { color }]}>{activity.category}</Text>
            </View>
          </View>
        </View>

        {/* Description */}
        {activity.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {activity.description}
          </Text>
        ) : null}

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerItem}>
            <Ionicons name="location-outline" size={11} color={COLORS.textMuted} />
            <Text style={styles.location} numberOfLines={1}>{activity.location.name}</Text>
          </View>
          <View style={styles.footerItem}>
            <Ionicons name="time-outline" size={11} color={COLORS.textMuted} />
            <Text style={styles.duration}>{activity.duration}m</Text>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flexDirection: 'row', gap: SPACING.sm },

  timeline: { width: 20, alignItems: 'center', paddingTop: 14 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  line: { width: 2, flex: 1, marginTop: 4 },

  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  header: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },

  badgeWrap: {
    width: 40, height: 40, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  badgeImage: { width: 40, height: 40, borderRadius: 10 },
  iconText: { fontSize: 20 },

  headerText: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.text, fontFamily: FONTS.bold },
  time: { fontSize: 12, color: COLORS.textMuted, marginTop: 2, fontFamily: FONTS.regular },

  meta: { alignItems: 'flex-end', gap: 4 },
  cost: { fontSize: 13, fontWeight: '600', color: COLORS.success },
  categoryBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  categoryText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },

  description: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginBottom: SPACING.sm },

  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: SPACING.sm },
  footerItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  location: { fontSize: 12, color: COLORS.textMuted, flex: 1 },
  duration: { fontSize: 12, color: COLORS.textMuted },
});
