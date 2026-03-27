import { useState, useRef, useCallback, useMemo } from 'react';
import {
  View, StyleSheet, TouchableOpacity, Text,
  ScrollView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { useTripStore } from '@/store';
import { ActivityBottomSheet } from '@/components';
import {
  buildMapPins, buildRouteForDay, fitRegion,
  getDayColor, MapPin,
} from '@/utils';
import { COLORS, SPACING } from '@/constants';

export default function MapScreen() {
  const router = useRouter();
  const { currentTrip } = useTripStore();
  const mapRef = useRef<MapView>(null);
  const [selectedDay, setSelectedDay] = useState<number | null>(null); // null = all days
  const [selectedPin, setSelectedPin] = useState<MapPin | null>(null);

  const days = currentTrip?.itinerary.itinerary ?? [];

  const allPins = useMemo(() => buildMapPins(days), [days]);

  const visiblePins = useMemo(
    () => (selectedDay === null ? allPins : allPins.filter(p => p.dayIndex === selectedDay)),
    [allPins, selectedDay],
  );

  const routeCoords = useMemo(
    () =>
      selectedDay !== null
        ? buildRouteForDay(days, selectedDay)
        : [],
    [days, selectedDay],
  );

  const initialRegion = useMemo(() => fitRegion(allPins), [allPins]);

  const handleDaySelect = useCallback(
    (dayIndex: number | null) => {
      setSelectedDay(dayIndex);
      const pins = dayIndex === null ? allPins : allPins.filter(p => p.dayIndex === dayIndex);
      if (pins.length === 0) return;
      const region = fitRegion(pins);
      mapRef.current?.animateToRegion(region, 500);
    },
    [allPins],
  );

  const handlePinPress = useCallback((pin: MapPin) => {
    setSelectedPin(pin);
  }, []);

  if (!currentTrip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No itinerary loaded.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={initialRegion}
        showsUserLocation
        showsCompass
        showsScale
        mapType="standard"
      >
        {/* Route polyline for selected day */}
        {routeCoords.length > 1 && selectedDay !== null && (
          <Polyline
            coordinates={routeCoords}
            strokeColor={getDayColor(selectedDay)}
            strokeWidth={3}
            lineDashPattern={[8, 4]}
          />
        )}

        {/* Pins */}
        {visiblePins.map((pin, idx) => (
          <Marker
            key={pin.id}
            coordinate={pin.coordinate}
            onPress={() => handlePinPress(pin)}
            anchor={{ x: 0.5, y: 1 }}
          >
            <View style={[styles.pin, { backgroundColor: getDayColor(pin.dayIndex) }]}>
              <Text style={styles.pinNumber}>{pin.activityIndex + 1}</Text>
            </View>
            <View style={[styles.pinTail, { borderTopColor: getDayColor(pin.dayIndex) }]} />
          </Marker>
        ))}
      </MapView>

      {/* Day filter strip */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          <TouchableOpacity
            style={[styles.filterChip, selectedDay === null && styles.filterChipActive]}
            onPress={() => handleDaySelect(null)}
          >
            <Text style={[styles.filterText, selectedDay === null && styles.filterTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {days.map((day, i) => (
            <TouchableOpacity
              key={day.day}
              style={[
                styles.filterChip,
                selectedDay === i && styles.filterChipActive,
                { borderColor: getDayColor(i) },
                selectedDay === i && { backgroundColor: getDayColor(i) },
              ]}
              onPress={() => handleDaySelect(i)}
            >
              <Text style={[styles.filterText, selectedDay === i && styles.filterTextActive]}>
                Day {day.day}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Back to cards button */}
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="list-outline" size={14} color={COLORS.text} />
        <Text style={styles.backBtnText}>Cards</Text>
      </TouchableOpacity>

      {/* Pin count badge */}
      <View style={styles.countBadge}>
        <Text style={styles.countText}>{visiblePins.length} locations</Text>
      </View>

      {/* Activity bottom sheet */}
      <ActivityBottomSheet pin={selectedPin} onClose={() => setSelectedPin(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  map: { flex: 1 },
  pin: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.3,
    shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  pinNumber: { color: '#fff', fontSize: 12, fontWeight: '800' },
  pinTail: {
    width: 0, height: 0, alignSelf: 'center',
    borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 7,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
  },
  filterContainer: {
    position: 'absolute',
    top: 12,
    left: 0,
    right: 0,
  },
  filterScroll: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
    flexDirection: 'row',
  },
  filterChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  filterTextActive: { color: '#fff' },
  backBtn: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  backBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  countBadge: {
    position: 'absolute',
    bottom: SPACING.xl,
    right: SPACING.lg,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  countText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: COLORS.textSecondary, fontSize: 16 },
});
