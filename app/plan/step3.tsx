import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTripStore } from '@/store';
import { useProfile } from '@/hooks/useProfile';
import { FormProgress, Chip } from '@/components';
import { COLORS, SPACING, TRAVEL_STYLES, INTERESTS, BUDGET_LEVELS } from '@/constants';

export default function Step3() {
  const router = useRouter();
  const { tripInput, setTripInput, isGenerating } = useTripStore();
  const { profile } = useProfile();

  // Pre-fill travel style from profile if not already set from a prior step
  const defaultStyle = Array.isArray(tripInput.travelStyle) && tripInput.travelStyle.length > 0
    ? tripInput.travelStyle
    : (profile?.travelStyle ?? []);

  const [travelStyle, setTravelStyle] = useState<string[]>(defaultStyle);
  const [interests, setInterests] = useState<string[]>(Array.isArray(tripInput.interests) ? tripInput.interests : []);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggleInterest = (item: string) => {
    setInterests(prev =>
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item],
    );
  };

  const toggleStyle = (item: string) => {
    setTravelStyle(prev =>
      prev.includes(item) ? prev.filter(s => s !== item) : [...prev, item],
    );
  };

  const surpriseMe = () => {
    const shuffled = [...TRAVEL_STYLES].sort(() => Math.random() - 0.5);
    setTravelStyle(shuffled.slice(0, 3) as string[]);
    const shuffledI = [...INTERESTS].sort(() => Math.random() - 0.5);
    setInterests(shuffledI.slice(0, 4) as string[]);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (travelStyle.length === 0) e.style = 'Pick at least one travel style';
    if (interests.length === 0) e.interests = 'Select at least one interest';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onGenerate = () => {
    if (!validate()) return;
    setTripInput({ travelStyle, interests });
    // Navigate to itinerary generation screen (Task #4)
    router.push('/itinerary/generate');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FormProgress total={3} current={2} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Your travel style</Text>
        <Text style={styles.subheading}>We'll personalise your itinerary around this</Text>

        {/* Travel Style */}
        <View style={styles.labelRow}>
          <Text style={styles.label}>Style</Text>
          <TouchableOpacity style={styles.surpriseBtn} onPress={surpriseMe}>
            <Ionicons name="shuffle-outline" size={12} color={COLORS.primary} />
            <Text style={styles.surpriseBtnText}>Surprise me</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.chips}>
          {TRAVEL_STYLES.map(s => (
            <Chip
              key={s}
              label={s}
              selected={travelStyle.includes(s)}
              onPress={() => toggleStyle(s)}
            />
          ))}
        </View>
        {errors.style ? <Text style={styles.error}>{errors.style}</Text> : null}

        {/* Interests */}
        <View style={[styles.labelRow, { marginTop: SPACING.xl }]}>
          <Text style={styles.label}>Interests</Text>
        </View>
        <View style={styles.chips}>
          {INTERESTS.map(i => (
            <Chip
              key={i}
              label={i}
              selected={interests.includes(i)}
              onPress={() => toggleInterest(i)}
            />
          ))}
        </View>
        {errors.interests ? <Text style={styles.error}>{errors.interests}</Text> : null}

        {/* Summary card */}
        {tripInput.destination && tripInput.startDate ? (
          <View style={styles.summary}>
            <Text style={styles.summaryTitle}>Your Trip</Text>
            <View style={styles.summaryRowInner}>
              <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.summaryRow}>{tripInput.destination}</Text>
            </View>
            <View style={styles.summaryRowInner}>
              <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.summaryRow}>
                {tripInput.days} days · {tripInput.travelers} traveler{(tripInput.travelers ?? 1) > 1 ? 's' : ''}
              </Text>
            </View>
            <View style={styles.summaryRowInner}>
              <Ionicons name="cash-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.summaryRow}>
                {BUDGET_LEVELS.find(b => b.value === tripInput.budgetLevel)?.label ?? tripInput.budgetLevel} · ${tripInput.budget?.toLocaleString()}
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, isGenerating && styles.btnDisabled]}
          onPress={onGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <ActivityIndicator color={COLORS.text} />
          ) : (
            <Text style={styles.btnText}>Generate Itinerary</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xl },
  heading: { fontSize: 26, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.xs },
  subheading: { fontSize: 15, color: COLORS.textSecondary, marginBottom: SPACING.xl },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.sm },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  surpriseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm, paddingVertical: 4,
    backgroundColor: COLORS.surfaceLight, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.border,
  },
  surpriseBtnText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  error: { fontSize: 12, color: COLORS.error, marginTop: SPACING.xs },
  summary: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: SPACING.md,
    marginTop: SPACING.xl,
    gap: SPACING.sm,
  },
  summaryTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: SPACING.xs, textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryRowInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryRow: { fontSize: 15, color: COLORS.text },
  footer: { flexDirection: 'row', padding: SPACING.lg, paddingTop: 0, gap: SPACING.sm },
  backBtn: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  backText: { color: COLORS.textSecondary, fontSize: 17, fontWeight: '600' },
  btn: { flex: 2, backgroundColor: COLORS.primary, padding: SPACING.md, borderRadius: 12, alignItems: 'center' },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: COLORS.text, fontSize: 17, fontWeight: '700' },
});
