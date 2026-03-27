import { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore, useTripStore } from '@/store';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { COLORS, SPACING } from '@/constants';

const APP_VERSION = '1.0.0';

export default function Profile() {
  const { user } = useAuthStore();
  const { signOut } = useAuth();
  const { profile, profileLoading } = useProfile();
  const { savedTrips } = useTripStore();
  const router = useRouter();

  const isGuest = user?.id === 'guest';
  const displayName = profile?.displayName ?? user?.name ?? 'Traveler';
  const initials = displayName[0]?.toUpperCase() ?? '?';

  const stats = useMemo(() => {
    const tripDests = new Set(savedTrips.map(t => t.input.destination));
    const manualTraveled = new Set(profile?.placesTraveled ?? []);
    const totalPlaces = new Set([...tripDests, ...manualTraveled]).size;
    return {
      trips: savedTrips.length,
      places: totalPlaces,
      wishlist: profile?.placesWishlist?.length ?? 0,
    };
  }, [savedTrips, profile]);

  const preferencesSummary = useMemo(() => {
    const parts: string[] = [];
    if (profile?.homeAirport) parts.push(profile.homeAirport);
    if (profile?.travelStyle?.length) parts.push(profile.travelStyle.slice(0, 2).join(', '));
    if (profile?.preferredAirlines?.length) parts.push(profile.preferredAirlines[0]);
    return parts.join(' · ') || 'Not set';
  }, [profile]);

  const placesSummary = useMemo(() => {
    const traveled = [
      ...new Set([...savedTrips.map(t => t.input.destination), ...(profile?.placesTraveled ?? [])]),
    ];
    const first = traveled.slice(0, 2).map(p => p.split(',')[0]).join(', ');
    return first || 'None yet';
  }, [savedTrips, profile]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Profile</Text>
        </View>

        {/* Avatar card */}
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <TouchableOpacity
              style={styles.avatarWrap}
              onPress={() => !isGuest && router.push('/profile/edit')}
              disabled={isGuest}
            >
              {profile?.avatarUrl ? (
                <Image source={{ uri: profile.avatarUrl }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitial}>{initials}</Text>
                </View>
              )}
              {!isGuest && (
                <View style={styles.editBadge}>
                  <Ionicons name="pencil" size={10} color="#fff" />
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.cardInfo}>
              <Text style={styles.name}>{displayName}</Text>
              <Text style={styles.email}>{user?.email}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{isGuest ? 'Guest' : 'Member'}</Text>
              </View>
            </View>

            {!isGuest && (
              <TouchableOpacity onPress={() => router.push('/profile/edit')} style={styles.editBtn}>
                <Ionicons name="create-outline" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{stats.trips}</Text>
              <Text style={styles.statLabel}>Trips</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNum}>{stats.places}</Text>
              <Text style={styles.statLabel}>Places visited</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNum}>{stats.wishlist}</Text>
              <Text style={styles.statLabel}>Wishlist</Text>
            </View>
          </View>
        </View>

        {/* Travel Preferences */}
        {!isGuest && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Travel</Text>
            <TouchableOpacity style={styles.row} onPress={() => router.push('/profile/preferences')}>
              <View style={styles.rowLeft}>
                <View style={[styles.rowIcon, { backgroundColor: '#4F6EF720' }]}>
                  <Ionicons name="compass-outline" size={18} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>Travel Preferences</Text>
                  <Text style={styles.rowSub} numberOfLines={1}>{preferencesSummary}</Text>
                </View>
              </View>
              <Text style={styles.rowChevron}>›</Text>
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.row} onPress={() => router.push('/profile/places')}>
              <View style={styles.rowLeft}>
                <View style={[styles.rowIcon, { backgroundColor: '#FF6B6B20' }]}>
                  <Ionicons name="earth-outline" size={18} color="#FF6B6B" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>My Places</Text>
                  <Text style={styles.rowSub} numberOfLines={1}>{placesSummary}</Text>
                </View>
              </View>
              <Text style={styles.rowChevron}>›</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Legal */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Legal</Text>
          <TouchableOpacity style={styles.row} onPress={() => router.push('/legal/privacy')}>
            <View style={styles.rowLeft}>
              <View style={[styles.rowIcon, { backgroundColor: '#4CAF5020' }]}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#4CAF50" />
              </View>
              <Text style={styles.rowLabel}>Privacy Policy</Text>
            </View>
            <Text style={styles.rowChevron}>›</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.row} onPress={() => router.push('/legal/terms')}>
            <View style={styles.rowLeft}>
              <View style={[styles.rowIcon, { backgroundColor: '#AB47BC20' }]}>
                <Ionicons name="document-text-outline" size={18} color="#AB47BC" />
              </View>
              <Text style={styles.rowLabel}>Terms of Service</Text>
            </View>
            <Text style={styles.rowChevron}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Account */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Account</Text>
          {!isGuest && (
            <>
              <TouchableOpacity style={styles.row} onPress={() => router.push('/(auth)/change-password')}>
                <View style={styles.rowLeft}>
                  <View style={[styles.rowIcon, { backgroundColor: '#FFB34720' }]}>
                    <Ionicons name="key-outline" size={18} color="#FFB347" />
                  </View>
                  <Text style={styles.rowLabel}>Change Password</Text>
                </View>
                <Text style={styles.rowChevron}>›</Text>
              </TouchableOpacity>
              <View style={styles.divider} />
            </>
          )}
          <TouchableOpacity style={styles.row} onPress={signOut}>
            <View style={styles.rowLeft}>
              <View style={[styles.rowIcon, { backgroundColor: '#FF6B6B20' }]}>
                <Ionicons name="log-out-outline" size={18} color="#FF6B6B" />
              </View>
              <Text style={[styles.rowLabel, { color: COLORS.error }]}>
                {isGuest ? 'Sign In / Create Account' : 'Sign Out'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>Faro v{APP_VERSION}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl, gap: SPACING.lg },

  pageHeader: { paddingBottom: SPACING.xs },
  pageTitle: { fontSize: 28, fontWeight: '800', color: COLORS.text },

  card: {
    backgroundColor: COLORS.surface, borderRadius: 16,
    borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden',
  },
  cardTop: {
    flexDirection: 'row', alignItems: 'center',
    padding: SPACING.lg, gap: SPACING.md,
  },
  avatarWrap: { position: 'relative' },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  avatarFallback: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInitial: { fontSize: 26, fontWeight: '700', color: '#fff' },
  editBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: COLORS.primary, borderRadius: 8,
    width: 18, height: 18, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: COLORS.surface,
  },
  cardInfo: { flex: 1, gap: 3 },
  name: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  email: { fontSize: 13, color: COLORS.textSecondary },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primary + '20', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  editBtn: { padding: SPACING.xs },

  statsRow: {
    flexDirection: 'row', borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  stat: { flex: 1, alignItems: 'center', paddingVertical: SPACING.md },
  statNum: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: COLORS.border, marginVertical: SPACING.sm },

  section: {
    backgroundColor: COLORS.surface, borderRadius: 16,
    borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden',
  },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: COLORS.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8,
    paddingHorizontal: SPACING.md, paddingTop: SPACING.md, paddingBottom: SPACING.xs,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: 12,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, flex: 1 },
  rowIcon: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 15, color: COLORS.text, fontWeight: '500' },
  rowSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  rowChevron: { fontSize: 20, color: COLORS.textMuted, lineHeight: 22 },
  divider: { height: 1, backgroundColor: COLORS.border, marginLeft: SPACING.md + 34 + SPACING.md },

  version: { textAlign: 'center', fontSize: 12, color: COLORS.textMuted },
});
