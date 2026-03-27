import { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useProfile } from '@/hooks/useProfile';
import { useTripStore, useAuthStore } from '@/store';
import { COLORS, SPACING } from '@/constants';

function PlaceRow({ place, onRemove, onPlan }: { place: string; onRemove: () => void; onPlan?: () => void }) {
  return (
    <View style={styles.placeRow}>
      <Text style={styles.placeText} numberOfLines={1}>{place}</Text>
      <View style={styles.placeActions}>
        {onPlan && (
          <TouchableOpacity onPress={onPlan} style={styles.planBtn} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
            <Ionicons name="navigate-outline" size={15} color={COLORS.primary} />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={onRemove} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
          <Ionicons name="close-circle-outline" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function Places() {
  const router = useRouter();
  const { profile, saveProfile } = useProfile();
  const { savedTrips } = useTripStore();
  const { setTripInput, resetTrip } = useTripStore();

  // Auto-include destinations from saved trips
  const tripDestinations = useMemo(
    () => [...new Set(savedTrips.map(t => t.input.destination))],
    [savedTrips],
  );

  // Manually added places (stored in profile)
  const [manualTraveled, setManualTraveled] = useState<string[]>(profile?.placesTraveled ?? []);
  const [wishlist, setWishlist] = useState<string[]>(profile?.placesWishlist ?? []);

  const [traveledInput, setTraveledInput] = useState('');
  const [wishlistInput, setWishlistInput] = useState('');
  const [saving, setSaving] = useState(false);

  // Combined traveled = trip destinations + manually added
  const allTraveled = useMemo(() => {
    const combined = [...new Set([...tripDestinations, ...manualTraveled])];
    return combined;
  }, [tripDestinations, manualTraveled]);

  const addTraveled = () => {
    const val = traveledInput.trim();
    if (!val || allTraveled.map(p => p.toLowerCase()).includes(val.toLowerCase())) {
      setTraveledInput(''); return;
    }
    setManualTraveled(prev => [...prev, val]);
    setTraveledInput('');
  };

  const removeTraveled = (place: string) => {
    // Can't remove auto-populated trip destinations from here
    setManualTraveled(prev => prev.filter(p => p !== place));
  };

  const addWishlist = () => {
    const val = wishlistInput.trim();
    if (!val || wishlist.map(p => p.toLowerCase()).includes(val.toLowerCase())) {
      setWishlistInput(''); return;
    }
    setWishlist(prev => [...prev, val]);
    setWishlistInput('');
  };

  const removeWishlist = (place: string) => setWishlist(prev => prev.filter(p => p !== place));

  const handlePlanTrip = (destination: string) => {
    Alert.alert(
      `Plan a trip to ${destination.split(',')[0]}`,
      'Start planning a new trip to this destination?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Plan trip',
          onPress: () => {
            resetTrip();
            setTripInput({ destination });
            router.push('/plan/step1');
          },
        },
      ],
    );
  };

  const handleSave = async () => {
    setSaving(true);
    const err = await saveProfile({
      placesTraveled: manualTraveled,
      placesWishlist: wishlist,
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
        <Text style={styles.headerTitle}>My Places</Text>
        {saving ? (
          <ActivityIndicator color={COLORS.primary} />
        ) : (
          <TouchableOpacity onPress={handleSave}>
            <Text style={styles.saveBtn}>Save</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* Places traveled */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="airplane" size={18} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Places I've Been</Text>
            <Text style={styles.sectionCount}>{allTraveled.length}</Text>
          </View>
          <Text style={styles.sectionSub}>Trips you've saved are added automatically. Add any others below.</Text>

          {allTraveled.length > 0 && (
            <View style={styles.placeList}>
              {allTraveled.map(place => (
                <PlaceRow
                  key={place}
                  place={place}
                  onRemove={() => removeTraveled(place)}
                />
              ))}
            </View>
          )}

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={traveledInput}
              onChangeText={setTraveledInput}
              placeholder="Add a destination…"
              placeholderTextColor={COLORS.textMuted}
              returnKeyType="done"
              onSubmitEditing={addTraveled}
              blurOnSubmit={false}
            />
            <TouchableOpacity
              style={[styles.addBtn, !traveledInput.trim() && styles.addBtnDisabled]}
              onPress={addTraveled}
              disabled={!traveledInput.trim()}
            >
              <Ionicons name="add" size={18} color={traveledInput.trim() ? '#fff' : COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Wishlist */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="heart" size={18} color="#FF6B6B" />
            <Text style={styles.sectionTitle}>Places I Want to Go</Text>
            <Text style={styles.sectionCount}>{wishlist.length}</Text>
          </View>
          <Text style={styles.sectionSub}>Tap the arrow on any destination to start planning a trip.</Text>

          {wishlist.length > 0 && (
            <View style={styles.placeList}>
              {wishlist.map(place => (
                <PlaceRow
                  key={place}
                  place={place}
                  onRemove={() => removeWishlist(place)}
                  onPlan={() => handlePlanTrip(place)}
                />
              ))}
            </View>
          )}

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={wishlistInput}
              onChangeText={setWishlistInput}
              placeholder="Add a destination…"
              placeholderTextColor={COLORS.textMuted}
              returnKeyType="done"
              onSubmitEditing={addWishlist}
              blurOnSubmit={false}
            />
            <TouchableOpacity
              style={[styles.addBtn, !wishlistInput.trim() && styles.addBtnDisabled]}
              onPress={addWishlist}
              disabled={!wishlistInput.trim()}
            >
              <Ionicons name="add" size={18} color={wishlistInput.trim() ? '#fff' : COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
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
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, flex: 1 },
  sectionCount: {
    fontSize: 12, fontWeight: '700', color: COLORS.primary,
    backgroundColor: COLORS.primary + '20', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  sectionSub: { fontSize: 13, color: COLORS.textMuted, lineHeight: 18 },

  placeList: {
    backgroundColor: COLORS.surface, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden',
  },
  placeRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.md, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  placeText: { flex: 1, fontSize: 15, color: COLORS.text },
  placeActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  planBtn: {},

  inputRow: { flexDirection: 'row', gap: SPACING.sm },
  input: {
    flex: 1, backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 10, paddingHorizontal: SPACING.md, paddingVertical: 10,
    color: COLORS.text, fontSize: 15,
  },
  addBtn: {
    backgroundColor: COLORS.primary, borderRadius: 10,
    width: 42, alignItems: 'center', justifyContent: 'center',
  },
  addBtnDisabled: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
});
