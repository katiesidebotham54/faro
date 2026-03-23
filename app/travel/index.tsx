import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTripStore } from '@/store';
import { useTravel } from '@/hooks/useTravel';
import { FlightCard, HotelCard } from '@/components';
import { getDaysBetween } from '@/utils';
import { COLORS, SPACING } from '@/constants';

type Tab = 'flights' | 'hotels';

export default function TravelScreen() {
  const { currentTrip } = useTripStore();
  const [activeTab, setActiveTab] = useState<Tab>('flights');

  const { flights, hotels, isLoading, error, usingMock, refresh } = useTravel(
    currentTrip?.input ?? null,
  );

  const nights = currentTrip
    ? getDaysBetween(currentTrip.input.startDate, currentTrip.input.endDate) - 1
    : 0;

  if (!currentTrip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>✈️</Text>
          <Text style={styles.emptyTitle}>No trip planned yet</Text>
          <Text style={styles.emptyText}>Generate an itinerary first to see travel options.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.destination}>{currentTrip.input.destination}</Text>
          <Text style={styles.dates}>
            {currentTrip.input.startDate} → {currentTrip.input.endDate}
            {' · '}{currentTrip.input.travelers} traveler{currentTrip.input.travelers > 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {/* Mock data notice */}
      {usingMock && (
        <View style={styles.mockBanner}>
          <Text style={styles.mockText}>
            {error ? '⚠️  Live data unavailable · ' : 'ℹ️  '}
            Showing sample results. Add Amadeus API keys to see live prices.
          </Text>
        </View>
      )}

      {/* Tab switcher */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'flights' && styles.tabActive]}
          onPress={() => setActiveTab('flights')}
        >
          <Text style={[styles.tabText, activeTab === 'flights' && styles.tabTextActive]}>
            ✈️  Flights {flights.length > 0 ? `(${flights.length})` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'hotels' && styles.tabActive]}
          onPress={() => setActiveTab('hotels')}
        >
          <Text style={[styles.tabText, activeTab === 'hotels' && styles.tabTextActive]}>
            🏨  Hotels {hotels.length > 0 ? `(${hotels.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={COLORS.primary} size="large" />
          <Text style={styles.loadingText}>Searching for the best options…</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refresh}
              tintColor={COLORS.primary}
            />
          }
        >
          {activeTab === 'flights' ? (
            flights.length > 0 ? (
              <>
                <Text style={styles.sectionHint}>
                  Pull to refresh · Prices shown per person · Tap to search on Google Flights
                </Text>
                {flights.map((f, i) => <FlightCard key={f.id} flight={f} index={i} />)}
              </>
            ) : (
              <EmptyState icon="✈️" text="No flights found for these dates." />
            )
          ) : (
            hotels.length > 0 ? (
              <>
                <Text style={styles.sectionHint}>
                  {nights} night{nights !== 1 ? 's' : ''} · Pull to refresh
                </Text>
                {hotels.map(h => <HotelCard key={h.id} hotel={h} nights={nights} />)}
              </>
            ) : (
              <EmptyState icon="🏨" text="No hotels found for this destination." />
            )
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.emptyInline}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    padding: SPACING.lg,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  destination: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  dates: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  mockBanner: {
    backgroundColor: '#1a1a00',
    borderBottomWidth: 1,
    borderBottomColor: '#3a3a00',
    padding: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  mockText: { fontSize: 12, color: '#a0a000' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1, paddingVertical: SPACING.md,
    alignItems: 'center',
    borderBottomWidth: 2, borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: COLORS.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted },
  tabTextActive: { color: COLORS.primary },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
  loadingText: { fontSize: 14, color: COLORS.textSecondary },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  sectionHint: {
    fontSize: 12, color: COLORS.textMuted,
    marginBottom: SPACING.md, lineHeight: 18,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  emptyInline: { alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  emptyIcon: { fontSize: 48, marginBottom: SPACING.md },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
});
