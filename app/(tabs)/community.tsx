import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert, ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  fetchCommunityTrips,
  toggleLike,
  shareTripToCommunity,
  removeSharedTrip,
  getSharedTripId,
  SharedTrip,
} from '@/services/communityService';
import { isSupabaseConfigured } from '@/services/supabase';
import { useTripStore } from '@/store';
import { useAuthStore } from '@/store';
import { useProfile } from '@/hooks/useProfile';
import { useDestinationImage } from '@/hooks/useDestinationImage';
import { LottieAnimation } from '@/components/LottieAnimation';
import { COLORS, SPACING } from '@/constants';

// ─── Destination color strip ──────────────────────────────────────────────────

const STRIP_COLORS = ['#4F6EF7', '#FF6B6B', '#4CAF50', '#AB47BC', '#FFB347', '#00BCD4', '#FF9800'];

function destColor(destination: string): string {
  let hash = 0;
  for (const ch of destination) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffff;
  return STRIP_COLORS[hash % STRIP_COLORS.length];
}

// ─── Community trip card ──────────────────────────────────────────────────────

interface CardProps {
  item: SharedTrip;
  currentUserId?: string;
  onLike: (id: string) => void;
  onUseItinerary: (item: SharedTrip) => void;
  onRemove?: (id: string) => void;
}

function CommunityCard({ item, currentUserId, onLike, onUseItinerary, onRemove }: CardProps) {
  const color = destColor(item.destination);
  const city = item.destination.split(',')[0];
  const country = item.destination.split(',')[1]?.trim() ?? '';
  const initial = city[0]?.toUpperCase() ?? '?';
  const isOwner = currentUserId === item.user_id;
  const imageUrl = useDestinationImage(item.destination);

  const firstDayActivities = item.trip_data?.itinerary?.itinerary?.[0]?.activities ?? [];
  const preview = firstDayActivities.slice(0, 3).map(a => a.name).join(' · ');

  const dateStr = new Date(item.created_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

  return (
    <TouchableOpacity style={styles.card} onPress={() => onUseItinerary(item)} activeOpacity={0.85}>
      {/* Hero image or color banner */}
      {imageUrl ? (
        <ImageBackground source={{ uri: imageUrl }} style={styles.hero} resizeMode="cover">
          <View style={styles.heroOverlay}>
            <View style={styles.heroBottom}>
              <Text style={styles.heroCity} numberOfLines={1}>{city}</Text>
              <View style={[styles.daysBadge, { backgroundColor: color }]}>
                <Text style={styles.daysBadgeText}>{item.days}d</Text>
              </View>
            </View>
          </View>
        </ImageBackground>
      ) : (
        <View style={[styles.heroBanner, { backgroundColor: color }]}>
          <Text style={styles.heroBannerInitial}>{initial}</Text>
          <View style={[styles.daysBadge, { backgroundColor: 'rgba(0,0,0,0.25)' }]}>
            <Text style={styles.daysBadgeText}>{item.days}d</Text>
          </View>
        </View>
      )}

      {/* Content */}
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            {!imageUrl && <Text style={styles.cardCity} numberOfLines={1}>{city}</Text>}
            {!!country && <Text style={styles.cardCountry}>{country}</Text>}
          </View>
          {isOwner && onRemove && (
            <TouchableOpacity
              onPress={() => onRemove(item.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.removeBtn}
            >
              <Ionicons name="trash-outline" size={14} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Style tags */}
        {item.travel_style.length > 0 && (
          <View style={styles.tagRow}>
            {item.travel_style.slice(0, 3).map(s => (
              <View key={s} style={[styles.tag, { backgroundColor: color + '20' }]}>
                <Text style={[styles.tagText, { color }]}>{s}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Day 1 preview */}
        {!!preview && (
          <Text style={styles.preview} numberOfLines={1}>{preview}</Text>
        )}

        {/* Footer */}
        <View style={styles.cardFooter}>
          <Text style={styles.sharedBy}>
            {item.display_name ? `by ${item.display_name}` : 'Anonymous'} · {dateStr}
          </Text>
          <TouchableOpacity
            style={styles.likeBtn}
            onPress={() => onLike(item.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={item.user_liked ? 'heart' : 'heart-outline'}
              size={15}
              color={item.user_liked ? COLORS.accent : COLORS.textMuted}
            />
            <Text style={[styles.likeCount, item.user_liked && { color: COLORS.accent }]}>
              {item.likes_count}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Share my trips modal ─────────────────────────────────────────────────────

function ShareMyTripsSection({
  userId,
  displayName,
  onShared,
}: {
  userId: string;
  displayName: string | null;
  onShared: () => void;
}) {
  const { savedTrips } = useTripStore();
  const [expanded, setExpanded] = useState(false);
  const [sharing, setSharing] = useState<string | null>(null);

  const handleShare = useCallback(async (tripId: string) => {
    if (userId === 'guest') {
      Alert.alert('Sign in required', 'Sign in with Google to share trips to the community.');
      return;
    }
    const trip = savedTrips.find(t => t.id === tripId);
    if (!trip) return;

    // Check if already shared
    const existing = await getSharedTripId(tripId, userId);
    if (existing) {
      Alert.alert('Already shared', 'This trip is already in the community feed.');
      return;
    }

    setSharing(tripId);
    const result = await shareTripToCommunity(trip, userId, displayName);
    setSharing(null);

    if (result) {
      Alert.alert('Shared!', `"${trip.input.destination}" is now live in the community feed.`);
      onShared();
    } else {
      Alert.alert('Error', 'Could not share trip. Please try again.');
    }
  }, [savedTrips, userId, displayName, onShared]);

  if (savedTrips.length === 0) return null;

  return (
    <View style={styles.shareSection}>
      <TouchableOpacity style={styles.shareToggle} onPress={() => setExpanded(e => !e)}>
        <View style={styles.shareToggleLeft}>
          <Ionicons name="share-social-outline" size={16} color={COLORS.primary} />
          <Text style={styles.shareToggleText}>Share one of my trips</Text>
        </View>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={14} color={COLORS.textMuted} />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.shareList}>
          {savedTrips.slice(0, 8).map(trip => (
            <TouchableOpacity
              key={trip.id}
              style={styles.shareRow}
              onPress={() => handleShare(trip.id)}
              disabled={sharing === trip.id}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.shareRowDest} numberOfLines={1}>{trip.input.destination}</Text>
                <Text style={styles.shareRowMeta}>{trip.input.days} days</Text>
              </View>
              {sharing === trip.id ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Ionicons name="arrow-up-circle-outline" size={20} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function Community() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { setTripInput, resetTrip } = useTripStore();
  const { profile } = useProfile();

  const [trips, setTrips] = useState<SharedTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Trips matching wishlist destinations
  const wishlist = profile?.placesWishlist ?? [];
  const forYouTrips = useMemo(() => {
    if (!wishlist.length) return [];
    return trips.filter(t =>
      wishlist.some(place =>
        t.destination.toLowerCase().includes(place.toLowerCase()) ||
        place.toLowerCase().includes(t.destination.split(',')[0].toLowerCase()),
      ),
    );
  }, [trips, wishlist]);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const data = await fetchCommunityTrips(user?.id);
    setTrips(data);
    if (isRefresh) setRefreshing(false);
    else setLoading(false);
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  const handleLike = useCallback(async (tripId: string) => {
    if (!user?.id || user.id === 'guest') {
      Alert.alert('Sign in required', 'Please sign in with Google to like trips.');
      return;
    }
    const result = await toggleLike(tripId, user.id);
    if (!result) {
      Alert.alert('Could not like this trip', 'Make sure you are signed in and try again.');
      return;
    }
    setTrips(prev =>
      prev.map(t =>
        t.id === tripId
          ? { ...t, user_liked: result.liked, likes_count: result.likes_count }
          : t,
      ),
    );
  }, [user?.id]);

  const handleUseItinerary = useCallback((item: SharedTrip) => {
    Alert.alert(
      `Plan a trip to ${item.destination.split(',')[0]}`,
      `Use this ${item.days}-day itinerary as inspiration?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Plan my trip',
          onPress: () => {
            resetTrip();
            setTripInput({
              destination: item.destination,
              days: item.days,
              travelStyle: item.travel_style,
              budgetLevel: (item.budget_level as any) ?? 'moderate',
            });
            router.push('/plan/step1');
          },
        },
      ],
    );
  }, [resetTrip, setTripInput, router]);

  const handleRemove = useCallback((sharedId: string) => {
    Alert.alert('Remove from community?', 'This will remove your shared trip from the feed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await removeSharedTrip(sharedId);
          setTrips(prev => prev.filter(t => t.id !== sharedId));
        },
      },
    ]);
  }, []);

  // ── Not configured state ──
  if (!isSupabaseConfigured) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.header}>
          <Text style={styles.title}>Community</Text>
        </View>
        <View style={styles.empty}>
          <Ionicons name="people-outline" size={52} color={COLORS.textMuted} style={styles.emptyIcon} />
          <Text style={styles.emptyTitle}>Supabase not connected</Text>
          <Text style={styles.emptySub}>
            Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to your .env to enable the community feed.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Community</Text>
          <Text style={styles.subtitle}>Itineraries shared by travellers</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={trips}
          keyExtractor={t => t.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={COLORS.primary}
            />
          }
          ListHeaderComponent={
            <View>
              {user?.id ? (
                <ShareMyTripsSection
                  userId={user.id}
                  displayName={user.name ?? null}
                  onShared={() => load(true)}
                />
              ) : null}

              {/* For You section — wishlist-matched trips */}
              {forYouTrips.length > 0 && (
                <View style={styles.sectionHeader}>
                  <Ionicons name="heart-outline" size={15} color={COLORS.accent} />
                  <Text style={styles.sectionHeaderText}>For You</Text>
                  <Text style={styles.sectionHeaderSub}>Based on your wishlist</Text>
                </View>
              )}
              {forYouTrips.map(item => (
                <CommunityCard
                  key={`fy-${item.id}`}
                  item={item}
                  currentUserId={user?.id}
                  onLike={handleLike}
                  onUseItinerary={handleUseItinerary}
                  onRemove={handleRemove}
                />
              ))}
              {forYouTrips.length > 0 && (
                <View style={styles.sectionDivider}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerLabel}>All trips</Text>
                  <View style={styles.dividerLine} />
                </View>
              )}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <LottieAnimation
                source={require('../../assets/animations/empty-community.json')}
                size={180}
                loop
              />
              <Text style={styles.emptyTitle}>No shared trips yet</Text>
              <Text style={styles.emptySub}>Be the first to share an itinerary with the community!</Text>
            </View>
          }
          renderItem={({ item }) => (
            <CommunityCard
              item={item}
              currentUserId={user?.id}
              onLike={handleLike}
              onUseItinerary={handleUseItinerary}
              onRemove={handleRemove}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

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
  subtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: SPACING.lg, paddingBottom: SPACING.xxl },

  // Share section
  shareSection: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
    overflow: 'hidden',
  },
  shareToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
  },
  shareToggleLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  shareToggleText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  shareList: { borderTopWidth: 1, borderTopColor: COLORS.border },
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  shareRowDest: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  shareRowMeta: { fontSize: 11, color: COLORS.textMuted, marginTop: 1 },

  // Card
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },

  // Hero image
  hero: { height: 140, width: '100%' },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.32)',
    justifyContent: 'flex-end',
    padding: SPACING.md,
  },
  heroBottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  heroCity: {
    fontSize: 20, fontWeight: '800', color: '#fff', flex: 1,
    textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  daysBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, marginLeft: SPACING.sm },
  daysBadgeText: { fontSize: 11, fontWeight: '800', color: '#fff' },

  // Color fallback banner
  heroBanner: {
    height: 80, width: '100%',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
  },
  heroBannerInitial: { fontSize: 28, fontWeight: '800', color: '#fff' },

  cardBody: { padding: SPACING.md },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: SPACING.xs },
  cardCity: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  cardCountry: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },

  removeBtn: { padding: 4 },

  tagRow: { flexDirection: 'row', gap: 5, flexWrap: 'wrap', marginBottom: SPACING.xs },
  tag: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  tagText: { fontSize: 10, fontWeight: '700' },

  preview: { fontSize: 12, color: COLORS.textSecondary, marginBottom: SPACING.sm },

  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sharedBy: { fontSize: 11, color: COLORS.textMuted, flex: 1 },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  likeCount: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },

  // For You section
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginBottom: SPACING.sm,
  },
  sectionHeaderText: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sectionHeaderSub: { fontSize: 12, color: COLORS.textMuted, flex: 1 },

  sectionDivider: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    marginVertical: SPACING.md,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },

  // Empty state
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl, marginTop: SPACING.xxl },
  emptyIcon: { marginBottom: SPACING.md },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.xs, textAlign: 'center', lineHeight: 21 },
});
