import { ScrollView, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTripStore } from '@/store';
import { COLORS, SPACING } from '@/constants';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

// ─── Data ──────────────────────────────────────────────────────────────────────

const FEATURED = [
  { dest: 'Tokyo, Japan',              tag: 'Culture & Food',        color: '#FF6B6B', days: 7  },
  { dest: 'Bali, Indonesia',           tag: 'Nature & Wellness',     color: '#4CAF50', days: 5  },
  { dest: 'Barcelona, Spain',          tag: 'Architecture & Beach',  color: '#4F6EF7', days: 5  },
  { dest: 'Kyoto, Japan',              tag: 'Temples & Tradition',   color: '#AB47BC', days: 4  },
  { dest: 'Cape Town, South Africa',   tag: 'Adventure & Scenery',   color: '#00BCD4', days: 6  },
  { dest: 'Lisbon, Portugal',          tag: 'History & Nightlife',   color: '#FFB347', days: 4  },
  { dest: 'Queenstown, New Zealand',   tag: 'Outdoor Adventure',     color: '#4CAF50', days: 5  },
  { dest: 'Marrakech, Morocco',        tag: 'Souks & Culture',       color: '#FF9800', days: 4  },
];

const MOODS: { label: string; icon: IoniconsName; styles: string[]; interests: string[] }[] = [
  { label: 'Adventure',  icon: 'compass-outline',    styles: ['Adventure', 'Nature'],         interests: ['Hiking', 'Sports'] },
  { label: 'Relaxation', icon: 'sunny-outline',      styles: ['Relaxation', 'Nature'],        interests: ['Beaches', 'Wellness'] },
  { label: 'Culture',    icon: 'library-outline',    styles: ['Cultural'],                    interests: ['Museums', 'History', 'Architecture'] },
  { label: 'Food',       icon: 'restaurant-outline', styles: ['Food & Drink'],                interests: ['Street Food', 'Local Culture'] },
  { label: 'City',       icon: 'business-outline',   styles: ['City Break'],                  interests: ['Nightlife', 'Shopping', 'Architecture'] },
  { label: 'Romantic',   icon: 'heart-outline',      styles: ['Romantic', 'Food & Drink'],    interests: ['Beaches', 'Local Culture'] },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Discover() {
  const router = useRouter();
  const { setTripInput, resetTrip } = useTripStore();

  const openDest = (dest: string) => {
    resetTrip();
    setTripInput({ destination: dest });
    router.push('/plan/step1');
  };

  const openMood = (mood: typeof MOODS[0]) => {
    resetTrip();
    setTripInput({ travelStyle: mood.styles, interests: mood.interests });
    router.push('/plan/step1');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.heading}>Discover</Text>
          <Text style={styles.subheading}>Where to next?</Text>
        </View>

        {/* Plan CTA */}
        <TouchableOpacity style={styles.ctaCard} onPress={() => { resetTrip(); router.push('/plan/step1'); }}>
          <View style={styles.ctaLeft}>
            <Ionicons name="map-outline" size={22} color={COLORS.primary} />
            <View>
              <Text style={styles.ctaTitle}>Plan a custom trip</Text>
              <Text style={styles.ctaSubtitle}>Tell Faro about your dream destination</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        {/* Mood section */}
        <Text style={styles.sectionTitle}>What's your mood?</Text>
        <View style={styles.moodGrid}>
          {MOODS.map(mood => (
            <TouchableOpacity
              key={mood.label}
              style={styles.moodCard}
              onPress={() => openMood(mood)}
              activeOpacity={0.75}
            >
              <Ionicons name={mood.icon} size={20} color={COLORS.primary} />
              <Text style={styles.moodLabel}>{mood.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Featured destinations */}
        <Text style={styles.sectionTitle}>Featured destinations</Text>
        {FEATURED.map(f => {
          const city = f.dest.split(',')[0];
          const country = f.dest.split(',')[1]?.trim() ?? '';
          const initial = city[0].toUpperCase();
          return (
            <TouchableOpacity
              key={f.dest}
              style={styles.destCard}
              onPress={() => openDest(f.dest)}
              activeOpacity={0.8}
            >
              <View style={[styles.destStrip, { backgroundColor: f.color }]}>
                <Text style={styles.destInitial}>{initial}</Text>
                <Text style={styles.destDays}>{f.days}d</Text>
              </View>
              <View style={styles.destContent}>
                <Text style={styles.destCity}>{city}</Text>
                <Text style={styles.destCountry}>{country}</Text>
                <View style={styles.destTagRow}>
                  <View style={[styles.destTag, { backgroundColor: f.color + '20' }]}>
                    <Text style={[styles.destTagText, { color: f.color }]}>{f.tag}</Text>
                  </View>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          );
        })}

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg },

  header: { marginBottom: SPACING.lg },
  heading: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  subheading: { fontSize: 15, color: COLORS.textSecondary, marginTop: 4 },

  ctaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.xl,
  },
  ctaLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, flex: 1 },
  ctaTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  ctaSubtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: SPACING.md,
  },

  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  moodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  moodLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text },

  destCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  destStrip: {
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: SPACING.md,
    alignSelf: 'stretch',
  },
  destInitial: { fontSize: 20, fontWeight: '800', color: '#fff' },
  destDays: { fontSize: 10, fontWeight: '700', color: '#ffffff99' },
  destContent: { flex: 1, padding: SPACING.md },
  destCity: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  destCountry: { fontSize: 12, color: COLORS.textMuted, marginBottom: SPACING.xs },
  destTagRow: { flexDirection: 'row' },
  destTag: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  destTagText: { fontSize: 11, fontWeight: '600' },
});
