import { useState, useMemo, useRef } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  ScrollView, Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTripStore } from '@/store';
import { FormProgress } from '@/components';
import { COLORS, SPACING } from '@/constants';
import { getDaysBetween } from '@/utils';

const DESTINATIONS = [
  'Tokyo, Japan', 'Osaka, Japan', 'Kyoto, Japan',
  'Paris, France', 'London, UK', 'Amsterdam, Netherlands',
  'Rome, Italy', 'Barcelona, Spain', 'Berlin, Germany',
  'Lisbon, Portugal', 'Prague, Czech Republic', 'Vienna, Austria',
  'Athens, Greece', 'Santorini, Greece', 'Dublin, Ireland',
  'Edinburgh, UK', 'Copenhagen, Denmark', 'Stockholm, Sweden',
  'New York, USA', 'Los Angeles, USA', 'Chicago, USA',
  'Miami, USA', 'San Francisco, USA', 'Las Vegas, USA',
  'Cancún, Mexico', 'Mexico City, Mexico', 'Havana, Cuba',
  'Rio de Janeiro, Brazil', 'Buenos Aires, Argentina', 'Lima, Peru',
  'Cartagena, Colombia', 'Machu Picchu, Peru',
  'Dubai, UAE', 'Istanbul, Turkey', 'Cairo, Egypt',
  'Marrakech, Morocco', 'Cape Town, South Africa', 'Nairobi, Kenya',
  'Zanzibar, Tanzania', 'Reykjavik, Iceland',
  'Singapore', 'Bangkok, Thailand', 'Phuket, Thailand',
  'Bali, Indonesia', 'Hong Kong', 'Seoul, South Korea',
  'Shanghai, China', 'Beijing, China',
  'Mumbai, India', 'Rajasthan, India',
  'Sydney, Australia', 'Melbourne, Australia', 'Queenstown, New Zealand',
  'Maldives', 'Seychelles',
];

// ─── Calendar helpers ─────────────────────────────────────────────────────────

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DOW = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const pad = (n: number) => String(n).padStart(2, '0');
const toYMD = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

const todayDate = new Date();
const todayStr = toYMD(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());

const formatShort = (dateStr: string) => {
  const parts = dateStr.split('-').map(Number);
  if (parts.length < 3 || parts.some(isNaN)) return '—';
  const [, m, d] = parts;
  return `${MONTH_NAMES[m - 1].slice(0, 3)} ${d}`;
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function Step1() {
  const router = useRouter();
  const { tripInput, setTripInput } = useTripStore();

  const [destination, setDestination] = useState(tripInput.destination ?? '');
  const [startDate, setStartDate] = useState(tripInput.startDate ?? '');
  const [endDate, setEndDate] = useState(tripInput.endDate ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [destFocused, setDestFocused] = useState(false);
  const destInputRef = useRef<TextInput>(null);

  // Calendar navigation
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());

  const canGoPrev =
    viewYear > todayDate.getFullYear() ||
    (viewYear === todayDate.getFullYear() && viewMonth > todayDate.getMonth());

  const prevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  // Build flat array of cells (null = empty leading slot, number = day)
  const cells = useMemo<(number | null)[]>(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    return [
      ...Array<null>(firstDow).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
  }, [viewYear, viewMonth]);

  const onDayPress = (day: number) => {
    const dateStr = toYMD(viewYear, viewMonth, day);
    if (dateStr < todayStr) return;

    // If no start or already have a full range, start fresh
    if (!startDate || endDate || dateStr < startDate) {
      setStartDate(dateStr);
      setEndDate('');
    } else if (dateStr === startDate) {
      // Deselect start
      setStartDate('');
    } else {
      setEndDate(dateStr);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!destination.trim()) e.destination = 'Pick a destination';
    if (!startDate) e.dates = 'Select a start date';
    else if (!endDate) e.dates = 'Select an end date';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onNext = () => {
    if (!validate()) return;
    setTripInput({
      destination: destination.trim(),
      startDate,
      endDate,
      days: getDaysBetween(startDate, endDate),
    });
    router.push('/plan/step2');
  };

  const suggestions = useMemo(() => {
    if (!destFocused || destination.length < 1) return [];
    return DESTINATIONS.filter(d =>
      d.toLowerCase().includes(destination.toLowerCase()),
    ).slice(0, 6);
  }, [destination, destFocused]);

  const tripDays = startDate && endDate ? getDaysBetween(startDate, endDate) : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FormProgress total={3} current={0} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Where are you going?</Text>
        <Text style={styles.subheading}>Tell us your dream destination</Text>

        {/* Destination */}
        <View style={styles.field}>
          <Text style={styles.label}>Destination</Text>
          <View style={[styles.destInputWrap, errors.destination ? styles.inputError : null, destFocused && styles.destInputFocused]}>
            <Text style={styles.destEmoji}>📍</Text>
            <TextInput
              ref={destInputRef}
              style={styles.destInput}
              placeholder="City or country…"
              placeholderTextColor={COLORS.textMuted}
              value={destination}
              onChangeText={v => { setDestination(v); setErrors(e => ({ ...e, destination: '' })); }}
              onFocus={() => setDestFocused(true)}
              onBlur={() => setTimeout(() => setDestFocused(false), 150)}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
            />
            {destination.length > 0 && (
              <TouchableOpacity onPress={() => setDestination('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.destClear}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          {suggestions.length > 0 && (
            <View style={styles.suggestions}>
              {suggestions.map(s => (
                <TouchableOpacity
                  key={s}
                  style={styles.suggestionItem}
                  onPress={() => { setDestination(s); setDestFocused(false); Keyboard.dismiss(); }}
                >
                  <Text style={styles.suggestionText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {errors.destination ? <Text style={styles.error}>{errors.destination}</Text> : null}
        </View>

        {/* Date range calendar */}
        <View style={styles.field}>
          <Text style={styles.label}>When?</Text>

          {/* Selected range summary */}
          <View style={[styles.rangeRow, errors.dates ? styles.inputError : null]}>
            <View style={styles.rangeDate}>
              <Text style={styles.rangeDateLabel}>FROM</Text>
              <Text style={[styles.rangeDateValue, !startDate && styles.rangeDatePlaceholder]}>
                {startDate ? formatShort(startDate) : '—'}
              </Text>
            </View>
            <Text style={styles.rangeArrow}>→</Text>
            <View style={styles.rangeDate}>
              <Text style={styles.rangeDateLabel}>TO</Text>
              <Text style={[styles.rangeDateValue, !endDate && styles.rangeDatePlaceholder]}>
                {endDate ? formatShort(endDate) : '—'}
              </Text>
            </View>
            {tripDays > 0 && (
              <View style={styles.daysChip}>
                <Text style={styles.daysChipText}>{tripDays} days</Text>
              </View>
            )}
          </View>
          {errors.dates ? <Text style={styles.error}>{errors.dates}</Text> : null}

          {/* Month navigation */}
          <View style={styles.monthHeader}>
            <TouchableOpacity
              onPress={prevMonth}
              disabled={!canGoPrev}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={[styles.monthNav, !canGoPrev && styles.monthNavDisabled]}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.monthTitle}>{MONTH_NAMES[viewMonth]} {viewYear}</Text>
            <TouchableOpacity
              onPress={nextMonth}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={styles.monthNav}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Day-of-week headers */}
          <View style={styles.dowRow}>
            {DOW.map(d => <Text key={d} style={styles.dowText}>{d}</Text>)}
          </View>

          {/* Day grid */}
          <View style={styles.grid}>
            {cells.map((day, i) => {
              if (day === null) return <View key={`e${i}`} style={styles.cell} />;

              const dateStr = toYMD(viewYear, viewMonth, day);
              const isPast = dateStr < todayStr;
              const isStart = dateStr === startDate;
              const isEnd = dateStr === endDate;
              const inRange = !!(startDate && endDate && dateStr > startDate && dateStr < endDate);
              const isToday = dateStr === todayStr;
              const isSelected = isStart || isEnd;

              return (
                <TouchableOpacity
                  key={day}
                  style={[styles.cell, inRange && styles.cellInRange]}
                  onPress={() => onDayPress(day)}
                  disabled={isPast}
                  activeOpacity={0.7}
                >
                  <View style={[styles.dayInner, isSelected && styles.dayInnerSelected]}>
                    <Text style={[
                      styles.dayText,
                      isPast && styles.dayTextPast,
                      isToday && !isSelected && styles.dayTextToday,
                      inRange && styles.dayTextInRange,
                      isSelected && styles.dayTextSelected,
                    ]}>
                      {day}
                    </Text>
                    {isToday && !isSelected && <View style={styles.todayDot} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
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
  field: { marginBottom: SPACING.lg },
  label: {
    fontSize: 13, fontWeight: '600', color: COLORS.textSecondary,
    marginBottom: SPACING.sm, textTransform: 'uppercase', letterSpacing: 0.5,
  },
  destInputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.surface, borderWidth: 1,
    borderColor: COLORS.border, borderRadius: 12,
    paddingHorizontal: SPACING.md, paddingVertical: 2,
  },
  destInputFocused: { borderColor: COLORS.primary },
  destEmoji: { fontSize: 16 },
  destInput: { flex: 1, color: COLORS.text, fontSize: 16, paddingVertical: SPACING.sm },
  destClear: { color: COLORS.textMuted, fontSize: 14, paddingLeft: 4 },
  suggestions: {
    backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, marginTop: 4, overflow: 'hidden',
  },
  suggestionItem: {
    padding: SPACING.md,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  suggestionText: { color: COLORS.text, fontSize: 15 },
  inputError: { borderColor: COLORS.error },
  error: { fontSize: 12, color: COLORS.error, marginTop: 4 },

  // Range display
  rangeRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, padding: SPACING.md, marginBottom: SPACING.md,
  },
  rangeDate: { flex: 1 },
  rangeDateLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 2 },
  rangeDateValue: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  rangeDatePlaceholder: { color: COLORS.textMuted, fontWeight: '400' },
  rangeArrow: { fontSize: 18, color: COLORS.textMuted, marginHorizontal: SPACING.sm },
  daysChip: {
    backgroundColor: COLORS.primary + '22', borderRadius: 20,
    paddingHorizontal: SPACING.sm, paddingVertical: 4,
  },
  daysChipText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },

  // Month navigation
  monthHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  monthTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  monthNav: { fontSize: 26, color: COLORS.text, lineHeight: 32, paddingHorizontal: 4 },
  monthNavDisabled: { color: COLORS.textMuted },

  // DOW row
  dowRow: { flexDirection: 'row', marginBottom: 4 },
  dowText: {
    width: '14.28%', textAlign: 'center', fontSize: 11,
    fontWeight: '600', color: COLORS.textMuted, textTransform: 'uppercase',
  },

  // Day grid
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  cellInRange: { backgroundColor: COLORS.primary + '18' },
  dayInner: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  dayInnerSelected: { backgroundColor: COLORS.primary },
  dayText: { fontSize: 14, fontWeight: '500', color: COLORS.text },
  dayTextPast: { color: COLORS.textMuted, opacity: 0.4 },
  dayTextToday: { color: COLORS.primary, fontWeight: '700' },
  dayTextInRange: { color: COLORS.text, fontWeight: '600' },
  dayTextSelected: { color: '#fff', fontWeight: '700' },
  todayDot: {
    position: 'absolute', bottom: 3, width: 4, height: 4,
    borderRadius: 2, backgroundColor: COLORS.primary,
  },

  // Footer
  footer: { padding: SPACING.lg, paddingTop: 0 },
  btn: { backgroundColor: COLORS.primary, padding: SPACING.md, borderRadius: 12, alignItems: 'center' },
  btnText: { color: COLORS.text, fontSize: 17, fontWeight: '700' },

});
