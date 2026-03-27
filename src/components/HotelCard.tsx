import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HotelOption } from '@/types';
import { COLORS, SPACING } from '@/constants';
import { formatCurrency } from '@/utils';

interface Props {
  hotel: HotelOption;
  nights: number;
  isSaved?: boolean;
  onSave?: () => void;
}

export function HotelCard({ hotel, nights, isSaved, onSave }: Props) {
  const totalCost = hotel.pricePerNight * nights;
  const stars = '★'.repeat(hotel.stars) + '☆'.repeat(Math.max(0, 5 - hotel.stars));

  return (
    <View style={styles.card}>
      {/* Star badge */}
      <View style={styles.header}>
        <View style={styles.starBadge}>
          <Text style={styles.starText}>{hotel.stars}★</Text>
        </View>
        <View style={styles.nameBlock}>
          <Text style={styles.name} numberOfLines={1}>{hotel.name}</Text>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={11} color={COLORS.textMuted} />
            <Text style={styles.location}>{hotel.location.name}</Text>
          </View>
        </View>
        <View style={styles.priceBlock}>
          <Text style={styles.price}>{formatCurrency(hotel.pricePerNight, hotel.currency)}</Text>
          <Text style={styles.priceLabel}>/ night</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.starsRow}>
          <Text style={styles.starsText}>{stars}</Text>
          <Text style={styles.totalText}>
            {nights} nights · {formatCurrency(totalCost, hotel.currency)} total
          </Text>
        </View>
        <View style={styles.footerActions}>
          {onSave && (
            <TouchableOpacity style={styles.saveBtn} onPress={onSave}>
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color={isSaved ? COLORS.primary : COLORS.textMuted}
              />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.bookBtn}
            onPress={() => Linking.openURL(hotel.bookingUrl)}
          >
            <Text style={styles.bookBtnText}>View →</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  starBadge: {
    width: 44, height: 44, borderRadius: 10,
    backgroundColor: '#2a1f00',
    borderWidth: 1, borderColor: '#4a3a00',
    alignItems: 'center', justifyContent: 'center',
  },
  starText: { fontSize: 13, fontWeight: '800', color: '#FFB347' },
  nameBlock: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  location: { fontSize: 12, color: COLORS.textMuted },
  priceBlock: { alignItems: 'flex-end' },
  price: { fontSize: 18, fontWeight: '800', color: COLORS.success },
  priceLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  starsRow: { gap: 2 },
  starsText: { fontSize: 13, color: '#FFB347' },
  totalText: { fontSize: 12, color: COLORS.textSecondary },
  footerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  saveBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
  },
  bookBtn: {
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.primary + '50',
  },
  bookBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
});
