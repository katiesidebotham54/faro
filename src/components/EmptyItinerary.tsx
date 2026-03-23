import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { COLORS, SPACING } from '@/constants';

export function EmptyItinerary() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.icon}>🗺️</Text>
        <Text style={styles.title}>No itinerary loaded</Text>
        <Text style={styles.subtitle}>Plan a new trip to get started</Text>
        <TouchableOpacity style={styles.btn} onPress={() => router.push('/plan/step1')}>
          <Text style={styles.btnText}>Plan a Trip</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  icon: { fontSize: 52 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginTop: SPACING.md },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginTop: SPACING.xs },
  btn: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  btnText: { color: COLORS.text, fontWeight: '700', fontSize: 16 },
});
