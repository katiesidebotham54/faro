import { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { useTrips } from '@/hooks/useTrips';
import { useWeather } from '@/hooks/useWeather';
import { TripCard, PackingListSheet, TripPackageSheet } from '@/components';
import { LottieAnimation } from '@/components/LottieAnimation';
import { useTripStore } from '@/store';
import { Trip } from '@/types';
import { COLORS, SPACING } from '@/constants';

export default function Trips() {
  const router = useRouter();
  const { savedTrips, isLoading, remove, duplicate, open } = useTrips();
  const { updateTripStatus } = useTripStore();
  const [search, setSearch] = useState('');
  const [shareTrip, setShareTrip] = useState<Trip | null>(null);
  const [packingTrip, setPackingTrip] = useState<Trip | null>(null);
  const swipeableRefs = useRef<Map<string, Swipeable | null>>(new Map());
  const { weather: packingWeather } = useWeather(
    packingTrip?.input.destination ?? null,
    packingTrip?.input.startDate ?? null,
    packingTrip?.input.endDate ?? null,
  );

  const filtered = savedTrips.filter(t =>
    t.input.destination.toLowerCase().includes(search.toLowerCase()),
  );

  const handleOpen = useCallback((trip: Trip) => {
    open(trip);
    router.push('/itinerary/view');
  }, [open, router]);

  const handleDelete = useCallback((trip: Trip) => {
    swipeableRefs.current.get(trip.id)?.close();
    Alert.alert(
      'Delete trip?',
      `Remove "${trip.input.destination}" from your saved trips?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => remove(trip.id) },
      ],
    );
  }, [remove]);

  const renderDeleteAction = useCallback((trip: Trip) => (
    <TouchableOpacity style={styles.deleteAction} onPress={() => handleDelete(trip)}>
      <Ionicons name="trash-outline" size={22} color="#fff" />
      <Text style={styles.deleteActionText}>Delete</Text>
    </TouchableOpacity>
  ), [handleDelete]);

  const handleDuplicate = useCallback(async (trip: Trip) => {
    const copy = await duplicate(trip);
    Alert.alert('Duplicated', `A copy of "${trip.input.destination}" has been saved.`);
  }, [duplicate]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>My Trips</Text>
        <TouchableOpacity style={styles.newBtn} onPress={() => router.push('/plan/step1')}>
          <Text style={styles.newBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      {savedTrips.length > 0 && (
        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search destinations…"
            placeholderTextColor={COLORS.textMuted}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} style={styles.clearBtn}>
              <Text style={styles.clearBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          {savedTrips.length === 0 ? (
            <LottieAnimation
              source={require('../../assets/animations/empty-trips.json')}
              size={180}
              loop
            />
          ) : (
            <Ionicons name="search-outline" size={52} color={COLORS.textMuted} style={styles.emptyIcon} />
          )}
          <Text style={styles.emptyTitle}>
            {savedTrips.length === 0 ? 'No trips yet' : 'No results'}
          </Text>
          <Text style={styles.emptySub}>
            {savedTrips.length === 0
              ? 'Plan your first trip to get started'
              : `No destinations matching "${search}"`}
          </Text>
          {savedTrips.length === 0 && (
            <TouchableOpacity style={styles.ctaBtn} onPress={() => router.push('/plan/step1')}>
              <Text style={styles.ctaBtnText}>Plan a Trip</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={t => t.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Swipeable
              ref={ref => { swipeableRefs.current.set(item.id, ref); }}
              renderRightActions={() => renderDeleteAction(item)}
              friction={2}
              rightThreshold={60}
              overshootRight={false}
            >
              <TripCard
                trip={item}
                onOpen={() => handleOpen(item)}
                onDuplicate={() => handleDuplicate(item)}
                onExport={() => setShareTrip(item)}
                onPacking={() => setPackingTrip(item)}
              />
            </Swipeable>
          )}
          ListHeaderComponent={
            <Text style={styles.count}>
              {filtered.length} trip{filtered.length !== 1 ? 's' : ''}
              {search ? ` matching "${search}"` : ''}
            </Text>
          }
        />
      )}

      {shareTrip && (
        <TripPackageSheet
          visible={!!shareTrip}
          trip={shareTrip}
          onClose={() => setShareTrip(null)}
        />
      )}

      {packingTrip && (
        <PackingListSheet
          visible={!!packingTrip}
          trip={packingTrip}
          weather={packingWeather}
          onClose={() => setPackingTrip(null)}
          onMarkConfirmed={() => {
            updateTripStatus(packingTrip.id, 'confirmed');
            setPackingTrip(t => t ? { ...t, status: 'confirmed' } : t);
          }}
          onMarkDone={() => {
            updateTripStatus(packingTrip.id, 'done');
            setPackingTrip(null);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  newBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
  },
  newBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    color: COLORS.text,
    fontSize: 15,
  },
  clearBtn: { position: 'absolute', right: SPACING.sm, padding: 4 },
  clearBtnText: { color: COLORS.textMuted, fontSize: 14 },
  list: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  count: { fontSize: 12, color: COLORS.textMuted, marginBottom: SPACING.sm },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  emptyIcon: { marginBottom: SPACING.md },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.xs, textAlign: 'center' },
  ctaBtn: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  ctaBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },

  deleteAction: {
    backgroundColor: COLORS.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: 16,
    marginBottom: SPACING.md,
    marginLeft: SPACING.sm,
    gap: 4,
  },
  deleteActionText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
