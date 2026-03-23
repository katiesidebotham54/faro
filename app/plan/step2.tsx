import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTripStore } from '@/store';
import { FormProgress, Chip, Stepper } from '@/components';
import { COLORS, SPACING, BUDGET_LEVELS } from '@/constants';
import { formatCurrency } from '@/utils';

const BUDGET_PRESETS = [500, 1000, 2500, 5000, 10000];

export default function Step2() {
  const router = useRouter();
  const { tripInput, setTripInput } = useTripStore();

  const [budget, setBudget] = useState(tripInput.budget ?? 2500);
  const [budgetLevel, setBudgetLevel] = useState(tripInput.budgetLevel ?? 'moderate');
  const [travelers, setTravelers] = useState(tripInput.travelers ?? 1);

  const onNext = () => {
    setTripInput({ budget, budgetLevel, travelers });
    router.push('/plan/step3');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FormProgress total={3} current={1} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Budget & group</Text>
        <Text style={styles.subheading}>Help us tailor your experience</Text>

        {/* Budget Level */}
        <Text style={styles.label}>Budget Style</Text>
        <View style={styles.budgetLevels}>
          {BUDGET_LEVELS.map(b => (
            <TouchableOpacity
              key={b.value}
              style={[styles.budgetCard, budgetLevel === b.value && styles.budgetCardSelected]}
              onPress={() => setBudgetLevel(b.value as typeof budgetLevel)}
            >
              <Text style={[styles.budgetTitle, budgetLevel === b.value && styles.budgetTitleSelected]}>
                {b.label}
              </Text>
              <Text style={styles.budgetDesc}>{b.description}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Budget Amount */}
        <Text style={[styles.label, { marginTop: SPACING.lg }]}>Total Budget</Text>
        <View style={styles.presets}>
          {BUDGET_PRESETS.map(p => (
            <Chip
              key={p}
              label={formatCurrency(p, 'USD').replace('.00', '')}
              selected={budget === p}
              onPress={() => setBudget(p)}
            />
          ))}
        </View>
        <View style={styles.budgetDisplay}>
          <Text style={styles.budgetAmount}>{formatCurrency(budget, 'USD').replace('.00', '')}</Text>
          <Text style={styles.budgetNote}>total for the trip</Text>
        </View>

        {/* Travelers */}
        <Text style={[styles.label, { marginTop: SPACING.lg }]}>Number of Travelers</Text>
        <View style={styles.stepperRow}>
          <Text style={styles.stepperLabel}>
            {travelers === 1 ? 'Solo' : travelers === 2 ? 'Couple' : `Group of ${travelers}`}
          </Text>
          <Stepper value={travelers} min={1} max={12} onChange={setTravelers} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={onNext}>
          <Text style={styles.btnText}>Next →</Text>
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
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: SPACING.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  budgetLevels: { gap: SPACING.sm },
  budgetCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.md,
  },
  budgetCardSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.surfaceLight },
  budgetTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textSecondary },
  budgetTitleSelected: { color: COLORS.primary },
  budgetDesc: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  budgetDisplay: { alignItems: 'center', paddingVertical: SPACING.md },
  budgetAmount: { fontSize: 32, fontWeight: '800', color: COLORS.text },
  budgetNote: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.md,
  },
  stepperLabel: { fontSize: 16, fontWeight: '600', color: COLORS.text },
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
  btnText: { color: COLORS.text, fontSize: 17, fontWeight: '700' },
});
