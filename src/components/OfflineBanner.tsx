import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING } from '@/constants';

export function OfflineBanner() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>You're offline — showing cached itinerary (read-only)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.warning,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
  },
  text: {
    color: '#000',
    fontSize: 12,
    fontWeight: '600',
  },
});
