import { useState, useMemo, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  ScrollView, Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTripStore } from '@/store';
import { FormProgress } from '@/components';
import { COLORS, FONTS, SPACING } from '@/constants';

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

// ─── Calendar helpers ──────────────────────────────────────────────────────────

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

const addDays = (dateStr: string, days: number): string => {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return toYMD(d.getFullYear(), d.getMonth(), d.getDate());
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface Leg {
  destination: string;
  days: number;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Step1() {
  const router = useRouter();
  const { tripInput, setTripInput } = useTripStore();

  // Restore from store (handles editing an existing trip)
  const [startDate, setStartDate] = useState(tripInput.startDate ?? '');
  const [legs, setLegs] = useState<Leg[]>(() => {
    if (tripInput.legs?.length) {
      return tripInput.legs.map(l => ({ destination: l.destination, days: l.days }));
    }
    return [{ destination: tripInput.destination ?? '', days: Math.max(1, tripInput.days || 1) }];
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [openSuggIdx, setOpenSuggIdx] = useState<number | null>(null);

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

  const cells = useMemo<(number | null)[]>(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    return [
      ...Array<null>(firstDow).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
  }, [viewYear, viewMonth]);

  // Derived
  const totalDays = useMemo(() => legs.reduce((s, l) => s + l.days, 0), [legs]);
  const endDate = useMemo(() => startDate ? addDays(startDate, totalDays - 1) : '', [startDate, totalDays]);

  const legDates = useMemo(() => {
    if (!startDate) return legs.map(() => ({ start: '', end: '' }));
    let current = startDate;
    return legs.map(l => {
      const start = current;
      const end = addDays(start, l.days - 1);
      current = addDays(end, 1);
      return { start, end };
    });
  }, [startDate, legs]);

  // Leg mutations
  const updateLeg = useCallback((idx: number, patch: Partial<Leg>) => {
    setLegs(prev => prev.map((l, i) => i === idx ? { ...l, ...patch } : l));
    setErrors(e => ({ ...e, destination: '' }));
  }, []);

  const addLeg = useCallback(() => {
    setLegs(prev => [...prev, { destination: '', days: 1 }]);
  }, []);

  const removeLeg = useCallback((idx: number) => {
    setLegs(prev => prev.filter((_, i) => i !== idx));
  }, []);

  // Suggestions for a leg
  const getSuggestions = (query: string) => {
    if (query.length < 1) return [];
    return DESTINATIONS.filter(d => d.toLowerCase().includes(query.toLowerCase())).slice(0, 6);
  };

  // Calendar: tap to set start date
  const onDayPress = (day: number) => {
    const dateStr = toYMD(viewYear, viewMonth, day);
    if (dateStr < todayStr) return;
    setStartDate(prev => prev === dateStr ? '' : dateStr);
    setErrors(e => ({ ...e, dates: '' }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (legs.some(l => !l.destination.trim())) e.destination = 'Enter a destination for each stop';
    if (!startDate) e.dates = 'Select a start date';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onNext = () => {
    if (!validate()) return;
    const overallDestination = legs.length === 1
      ? legs[0].destination.trim()
      : legs.map(l => l.destination.split(',')[0].trim()).join(' → ');

    setTripInput({
      destination: overallDestination,
      startDate,
      endDate,
      days: totalDays,
      legs: legs.length > 1
        ? legDates.map((dates, i) => ({
            destination: legs[i].destination.trim(),
            startDate: dates.start,
            endDate: dates.end,
            days: legs[i].days,
          }))
        : undefined,
    });
    router.push('/plan/step2');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FormProgress total={3} current={0} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heading}>Where are you going?</Text>
        <Text style={styles.subheading}>Add one or more stops for your trip</Text>

        {/* ── Stops ── */}
        <View style={styles.field}>
          <Text style={styles.label}>Stops</Text>

          {legs.map((leg, i) => {
            const dates = legDates[i];
            const suggs = getSuggestions(leg.destination);
            const showSugg = openSuggIdx === i && suggs.length > 0;

            return (
              <View key={i} style={styles.legCard}>
                {/* Leg number + remove */}
                <View style={styles.legMeta}>
                  <View style={styles.legBadge}>
                    <Text style={styles.legBadgeText}>Stop {i + 1}</Text>
                  </View>
                  {legs.length > 1 && (
                    <TouchableOpacity onPress={() => removeLeg(i)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Destination input */}
                <View style={[
                  styles.destInputWrap,
                  errors.destination && !leg.destination ? styles.inputError : null,
                ]}>
                  <Ionicons name="location-outline" size={16} color={COLORS.textMuted} />
                  <TextInput
                    style={styles.destInput}
                    placeholder="City or country…"
                    placeholderTextColor={COLORS.textMuted}
                    value={leg.destination}
                    onChangeText={v => { updateLeg(i, { destination: v }); setOpenSuggIdx(i); }}
                    onFocus={() => setOpenSuggIdx(i)}
                    onBlur={() => setTimeout(() => setOpenSuggIdx(null), 150)}
                    returnKeyType="done"
                    onSubmitEditing={() => Keyboard.dismiss()}
                  />
                  {leg.destination.length > 0 && (
                    <TouchableOpacity onPress={() => updateLeg(i, { destination: '' })} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Text style={styles.destClear}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Autocomplete suggestions */}
                {showSugg && (
                  <View style={styles.suggestions}>
                    {suggs.map(s => (
                      <TouchableOpacity
                        key={s}
                        style={styles.suggestionItem}
                        onPress={() => { updateLeg(i, { destination: s }); setOpenSuggIdx(null); Keyboard.dismiss(); }}
                      >
                        <Text style={styles.suggestionText}>{s}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Date range + days stepper */}
                <View style={styles.daysRow}>
                  <View style={styles.datesInfo}>
                    {dates.start
                      ? <Text style={styles.datesText}>{formatShort(dates.start)} → {formatShort(dates.end)}</Text>
                      : <Text style={styles.datesPlaceholder}>Set start date below</Text>
                    }
                  </View>
                  <View style={styles.stepper}>
                    <TouchableOpacity
                      style={[styles.stepperBtn, leg.days <= 1 && styles.stepperBtnDisabled]}
                      onPress={() => updateLeg(i, { days: Math.max(1, leg.days - 1) })}
                      disabled={leg.days <= 1}
                    >
                      <Ionicons name="remove" size={14} color={leg.days <= 1 ? COLORS.textMuted : COLORS.text} />
                    </TouchableOpacity>
                    <Text style={styles.stepperVal}>{leg.days}d</Text>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => updateLeg(i, { days: leg.days + 1 })}
                    >
                      <Ionicons name="add" size={14} color={COLORS.text} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}

          {errors.destination ? <Text style={styles.error}>{errors.destination}</Text> : null}

          {/* Add stop */}
          <TouchableOpacity style={styles.addStopBtn} onPress={addLeg}>
            <Ionicons name="add-circle-outline" size={18} color={COLORS.accent} />
            <Text style={styles.addStopText}>Add another stop</Text>
          </TouchableOpacity>
        </View>

        {/* ── Start date calendar ── */}
        <View style={styles.field}>
          <Text style={styles.label}>When do you leave?</Text>

          {/* Date summary row */}
          <View style={[styles.rangeRow, errors.dates ? styles.inputError : null]}>
            <View style={styles.rangeDate}>
              <Text style={styles.rangeDateLabel}>START</Text>
              <Text style={[styles.rangeDateValue, !startDate && styles.rangeDatePlaceholder]}>
                {startDate ? formatShort(startDate) : '—'}
              </Text>
            </View>
            <Text style={styles.rangeArrow}>→</Text>
            <View style={styles.rangeDate}>
              <Text style={styles.rangeDateLabel}>RETURN</Text>
              <Text style={[styles.rangeDateValue, !endDate && styles.rangeDatePlaceholder]}>
                {endDate ? formatShort(endDate) : '—'}
              </Text>
            </View>
            {startDate && totalDays > 0 && (
              <View style={styles.daysChip}>
                <Text style={styles.daysChipText}>{totalDays} days</Text>
              </View>
            )}
          </View>
          {errors.dates ? <Text style={styles.error}>{errors.dates}</Text> : null}

          {/* Month navigation */}
          <View style={styles.monthHeader}>
            <TouchableOpacity onPress={prevMonth} disabled={!canGoPrev} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Text style={[styles.monthNav, !canGoPrev && styles.monthNavDisabled]}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.monthTitle}>{MONTH_NAMES[viewMonth]} {viewYear}</Text>
            <TouchableOpacity onPress={nextMonth} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Text style={styles.monthNav}>›</Text>
            </TouchableOpacity>
          </View>

          {/* DOW headers */}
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
              const inRange = !!(startDate && endDate && dateStr > startDate && dateStr <= endDate);
              const isToday = dateStr === todayStr;

              return (
                <TouchableOpacity
                  key={day}
                  style={[styles.cell, inRange && styles.cellInRange]}
                  onPress={() => onDayPress(day)}
                  disabled={isPast}
                  activeOpacity={0.7}
                >
                  <View style={[styles.dayInner, isStart && styles.dayInnerSelected]}>
                    <Text style={[
                      styles.dayText,
                      isPast && styles.dayTextPast,
                      isToday && !isStart && styles.dayTextToday,
                      inRange && styles.dayTextInRange,
                      isStart && styles.dayTextSelected,
                    ]}>
                      {day}
                    </Text>
                    {isToday && !isStart && <View style={styles.todayDot} />}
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
  heading: { fontSize: 26, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.xs, fontFamily: FONTS.extraBold },
  subheading: { fontSize: 15, color: COLORS.textSecondary, marginBottom: SPACING.xl },
  field: { marginBottom: SPACING.lg },
  label: {
    fontSize: 13, fontWeight: '600', color: COLORS.textSecondary,
    marginBottom: SPACING.sm, textTransform: 'uppercase', letterSpacing: 0.5,
  },

  // ── Leg card ──
  legCard: {
    backgroundColor: COLORS.surface, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.border,
    padding: SPACING.md, marginBottom: SPACING.sm,
  },
  legMeta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.sm,
  },
  legBadge: {
    backgroundColor: COLORS.primary + '22', paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: 20,
  },
  legBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary, fontFamily: FONTS.bold },

  // ── Destination input ──
  destInputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.surfaceLight, borderWidth: 1,
    borderColor: COLORS.border, borderRadius: 10,
    paddingHorizontal: SPACING.md, paddingVertical: 2,
    marginBottom: SPACING.sm,
  },
  destInputFocused: { borderColor: COLORS.primary },
  destInput: { flex: 1, color: COLORS.text, fontSize: 15, paddingVertical: SPACING.sm },
  destClear: { color: COLORS.textMuted, fontSize: 14, paddingLeft: 4 },
  suggestions: {
    backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 10, marginBottom: SPACING.sm, overflow: 'hidden',
  },
  suggestionItem: {
    padding: SPACING.md,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  suggestionText: { color: COLORS.text, fontSize: 14 },
  inputError: { borderColor: COLORS.error },
  error: { fontSize: 12, color: COLORS.error, marginTop: 4 },

  // ── Days row ──
  daysRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  datesInfo: { flex: 1 },
  datesText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  datesPlaceholder: { fontSize: 13, color: COLORS.textMuted },
  stepper: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.surfaceLight, borderRadius: 10,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: SPACING.xs, paddingVertical: 4,
  },
  stepperBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 6 },
  stepperBtnDisabled: { opacity: 0.4 },
  stepperVal: { fontSize: 14, fontWeight: '700', color: COLORS.text, minWidth: 26, textAlign: 'center', fontFamily: FONTS.bold },

  // ── Add stop ──
  addStopBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md,
    borderRadius: 10, borderWidth: 1, borderColor: COLORS.accent + '50',
    borderStyle: 'dashed', justifyContent: 'center', marginTop: 4,
  },
  addStopText: { fontSize: 14, fontWeight: '600', color: COLORS.accent, fontFamily: FONTS.semiBold },

  // ── Date summary ──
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

  // ── Calendar ──
  monthHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  monthTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, fontFamily: FONTS.bold },
  monthNav: { fontSize: 26, color: COLORS.text, lineHeight: 32, paddingHorizontal: 4 },
  monthNavDisabled: { color: COLORS.textMuted },
  dowRow: { flexDirection: 'row', marginBottom: 4 },
  dowText: {
    width: '14.28%', textAlign: 'center', fontSize: 11,
    fontWeight: '600', color: COLORS.textMuted, textTransform: 'uppercase',
  },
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

  // ── Footer ──
  footer: { padding: SPACING.lg, paddingTop: 0 },
  btn: { backgroundColor: COLORS.primary, padding: SPACING.md, borderRadius: 12, alignItems: 'center' },
  btnText: { color: COLORS.text, fontSize: 17, fontWeight: '700', fontFamily: FONTS.bold },
});
