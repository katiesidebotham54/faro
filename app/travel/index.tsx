import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTripStore } from '@/store';
import { useTravel } from '@/hooks/useTravel';
import { useProfile } from '@/hooks/useProfile';
import { AirportInput } from '@/components';
import { getDaysBetween } from '@/utils';
import { BookingPlatform } from '@/services/travelService';
import { COLORS, SPACING } from '@/constants';

type Tab = 'flights' | 'hotels';

// ─── Platform card ────────────────────────────────────────────────────────────

function PlatformCard({ platform }: { platform: BookingPlatform }) {
  const initial = platform.name[0];

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => Linking.openURL(platform.url)}
      activeOpacity={0.75}
    >
      {/* Color strip */}
      <View style={[styles.cardStrip, { backgroundColor: platform.color }]}>
        <Text style={styles.cardInitial}>{initial}</Text>
      </View>

      {/* Content */}
      <View style={styles.cardBody}>
        <Text style={styles.cardName}>{platform.name}</Text>
        <Text style={styles.cardTagline}>{platform.tagline}</Text>
      </View>

      {/* Action */}
      <View style={styles.cardAction}>
        <Text style={[styles.cardActionText, { color: platform.color }]}>Search</Text>
        <Ionicons name="open-outline" size={13} color={platform.color} />
      </View>
    </TouchableOpacity>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function TravelScreen() {
  const { currentTrip, savedTrips } = useTripStore();
  const { profile } = useProfile();
  const [activeTab, setActiveTab] = useState<Tab>('flights');
  const [origin, setOrigin] = useState<string | null>(null);

  // Default origin to profile home airport once loaded
  useEffect(() => {
    if (profile?.homeAirport && origin === null) {
      setOrigin(profile.homeAirport);
    }
  }, [profile?.homeAirport]);

  const displayTrip = currentTrip ?? savedTrips[0] ?? null;
  const isUsingFallback = !currentTrip && !!savedTrips[0];

  const { flightLinks, hotelLinks } = useTravel(
    displayTrip?.input ?? null,
    origin ?? 'NYC',
  );

  const nights = displayTrip
    ? Math.max(getDaysBetween(displayTrip.input.startDate, displayTrip.input.endDate) - 1, 1)
    : 0;

  const dest = displayTrip?.input.destination ?? '';
  const destCity = dest.split(',')[0];

  // ── Empty state ──
  if (!displayTrip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.empty}>
          <Ionicons name="airplane-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No trip planned yet</Text>
          <Text style={styles.emptyText}>Generate an itinerary first to see travel options.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.destination}>{destCity}</Text>
          <Text style={styles.dates}>
            {displayTrip.input.startDate} → {displayTrip.input.endDate}
            {'  ·  '}{displayTrip.input.travelers} traveler{displayTrip.input.travelers > 1 ? 's' : ''}
          </Text>
          {isUsingFallback && (
            <Text style={styles.fallbackNote}>Most recent trip · open a trip to update</Text>
          )}
        </View>
      </View>

      {/* ── Tabs ── */}
      <View style={styles.tabs}>
        {(['flights', 'hotels'] as Tab[]).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Ionicons
              name={tab === 'flights' ? 'airplane-outline' : 'bed-outline'}
              size={15}
              color={activeTab === tab ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'flights' ? 'Flights' : 'Hotels'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'flights' ? (
          <>
            {/* Origin selector */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Flying from</Text>
              <AirportInput
                value={origin}
                onChange={setOrigin}
              />
            </View>

            {/* Route summary */}
            {origin && (
              <View style={styles.routePill}>
                <Ionicons name="airplane-outline" size={13} color={COLORS.primary} />
                <Text style={styles.routeText}>
                  {origin} → {destCity} · {displayTrip.input.startDate}
                  {displayTrip.input.endDate !== displayTrip.input.startDate
                    ? ` · Return ${displayTrip.input.endDate}`
                    : ''}
                  {' · '}{displayTrip.input.travelers} pax
                </Text>
              </View>
            )}

            {/* Flight platform cards */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Search on</Text>
              {flightLinks.map(p => <PlatformCard key={p.id} platform={p} />)}
            </View>
          </>
        ) : (
          <>
            {/* Stay summary */}
            <View style={styles.routePill}>
              <Ionicons name="bed-outline" size={13} color={COLORS.primary} />
              <Text style={styles.routeText}>
                {destCity} · {displayTrip.input.startDate} → {displayTrip.input.endDate}
                {' · '}{nights} night{nights !== 1 ? 's' : ''}
                {' · '}{displayTrip.input.travelers} guest{displayTrip.input.travelers > 1 ? 's' : ''}
              </Text>
            </View>

            {/* Hotel platform cards */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Search on</Text>
              {hotelLinks.map(p => <PlatformCard key={p.id} platform={p} />)}
            </View>
          </>
        )}

        {/* Footer note */}
        <View style={styles.footer}>
          <Ionicons name="information-circle-outline" size={13} color={COLORS.textMuted} />
          <Text style={styles.footerText}>
            Prices are shown on each platform. Faro doesn't process bookings.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: SPACING.lg,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  destination: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  dates: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  fallbackNote: { fontSize: 11, color: COLORS.textMuted, marginTop: 3, fontStyle: 'italic' },

  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1, paddingVertical: SPACING.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, borderBottomWidth: 2, borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: COLORS.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted },
  tabTextActive: { color: COLORS.primary },

  scroll: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: SPACING.xxl },

  section: { gap: SPACING.sm },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: COLORS.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8,
  },

  routePill: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.xs,
    backgroundColor: COLORS.primary + '15',
    borderRadius: 10, borderWidth: 1, borderColor: COLORS.primary + '30',
    paddingHorizontal: SPACING.md, paddingVertical: 8,
  },
  routeText: { fontSize: 13, color: COLORS.primary, fontWeight: '600', flex: 1 },

  // Platform card
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  cardStrip: {
    width: 52, alignSelf: 'stretch',
    alignItems: 'center', justifyContent: 'center',
  },
  cardInitial: { fontSize: 20, fontWeight: '800', color: '#fff' },
  cardBody: { flex: 1, padding: SPACING.md },
  cardName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  cardTagline: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  cardAction: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: SPACING.md,
  },
  cardActionText: { fontSize: 13, fontWeight: '700' },

  footer: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.xs,
    paddingTop: SPACING.sm,
  },
  footerText: { fontSize: 12, color: COLORS.textMuted, flex: 1, lineHeight: 18 },

  // Empty state
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginTop: SPACING.md },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.xs },
});
