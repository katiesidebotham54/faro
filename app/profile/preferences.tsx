import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AutocompleteTagInput, AirportInput } from '@/components';
import { useProfile } from '@/hooks/useProfile';
import { COLORS, SPACING, AIRLINES, HOTEL_BRANDS } from '@/constants';

const TRAVEL_STYLES = [
  'Adventure', 'Relaxation', 'Cultural', 'Foodie',
  'Budget', 'Luxury', 'Family', 'Solo', 'Romantic', 'Business',
];
const DIETARY_OPTIONS = [
  'Vegetarian', 'Vegan', 'Halal', 'Kosher',
  'Gluten-Free', 'Dairy-Free', 'Nut-Free', 'Pescatarian',
];

export default function Preferences() {
  const router = useRouter();
  const { profile, saveProfile } = useProfile();

  const [homeAirport, setHomeAirport] = useState<string | null>(profile?.homeAirport ?? null);
  const [airlines, setAirlines] = useState<string[]>(profile?.preferredAirlines ?? []);
  const [hotels, setHotels] = useState<string[]>(profile?.preferredHotels ?? []);
  const [travelStyle, setTravelStyle] = useState<string[]>(profile?.travelStyle ?? []);
  const [dietary, setDietary] = useState<string[]>(profile?.dietaryRestrictions ?? []);
  const [saving, setSaving] = useState(false);

  const toggleChip = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.includes(val) ? list.filter(x => x !== val) : [...list, val]);
  };

  const handleSave = async () => {
    setSaving(true);
    const err = await saveProfile({
      homeAirport: homeAirport ?? null,
      preferredAirlines: airlines,
      preferredHotels: hotels,
      travelStyle,
      dietaryRestrictions: dietary,
    });
    setSaving(false);
    if (err) { Alert.alert('Error', err); return; }
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Travel Preferences</Text>
        {saving ? (
          <ActivityIndicator color={COLORS.primary} />
        ) : (
          <TouchableOpacity onPress={handleSave}>
            <Text style={styles.saveBtn}>Save</Text>
          </TouchableOpacity>
        )}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Home airport */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Home Airport</Text>
            <Text style={styles.sectionSub}>Your default departure airport for flight searches.</Text>
            <AirportInput value={homeAirport} onChange={setHomeAirport} />
          </View>

          {/* Travel style */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Travel Style</Text>
            <Text style={styles.sectionSub}>Select all that apply — used to personalise your itineraries.</Text>
            <View style={styles.chipGrid}>
              {TRAVEL_STYLES.map(style => {
                const active = travelStyle.includes(style);
                return (
                  <TouchableOpacity
                    key={style}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => toggleChip(travelStyle, setTravelStyle, style)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{style}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Dietary restrictions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dietary Restrictions</Text>
            <Text style={styles.sectionSub}>Helps tailor restaurant and food recommendations.</Text>
            <View style={styles.chipGrid}>
              {DIETARY_OPTIONS.map(opt => {
                const active = dietary.includes(opt);
                return (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => toggleChip(dietary, setDietary, opt)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Preferred airlines */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preferred Airlines</Text>
            <Text style={styles.sectionSub}>We'll prioritise these when searching flights.</Text>
            <AutocompleteTagInput
              label=""
              tags={airlines}
              onChange={setAirlines}
              suggestions={AIRLINES}
              placeholder="Search airline…"
              hint="Type to search or add a custom name"
            />
          </View>

          {/* Preferred hotels */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preferred Hotel Brands</Text>
            <Text style={styles.sectionSub}>We'll prioritise these when searching hotels.</Text>
            <AutocompleteTagInput
              label=""
              tags={hotels}
              onChange={setHotels}
              suggestions={HOTEL_BRANDS}
              placeholder="Search hotel brand…"
              hint="Type to search or add a custom name"
            />
          </View>

          {/* Bottom padding so content is not hidden behind keyboard */}
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  saveBtn: { fontSize: 16, fontWeight: '700', color: COLORS.primary },

  scroll: { padding: SPACING.lg, gap: SPACING.xl },

  section: { gap: SPACING.sm },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sectionSub: { fontSize: 13, color: COLORS.textMuted, lineHeight: 18, marginTop: -4 },

  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: 20, borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: 14, paddingVertical: 7,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: '#fff' },
});
