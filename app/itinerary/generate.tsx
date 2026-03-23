import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTripStore } from '@/store';
import { generateItinerary } from '@/services/aiService';
import { normalizeError } from '@/services/errorService';
import { generateId } from '@/utils';
import { COLORS, SPACING } from '@/constants';
import { TripInput } from '@/types';

// Rough expected JSON size for progress estimation (~1400 chars per day)
const EXPECTED_CHARS_PER_DAY = 1400;

const LOADING_MESSAGES = [
  'Researching your destination…',
  'Finding hidden gems…',
  'Optimising your route…',
  'Checking local tips…',
  'Crafting your perfect days…',
  'Adding finishing touches…',
];

export default function GenerateScreen() {
  const router = useRouter();
  const { tripInput, setCurrentTrip, setGenerating } = useTripStore();

  const [messageIndex, setMessageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [charsReceived, setCharsReceived] = useState(0);

  const pulseAnim = useRef(new Animated.Value(0.4)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const hasStarted = useRef(false);
  const startTime = useRef<number>(0);

  const expectedChars = (tripInput.days ?? 7) * EXPECTED_CHARS_PER_DAY;

  // Pulse animation
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 900, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  // Cycle loading messages
  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex(i => (i + 1) % LOADING_MESSAGES.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  // Animate progress bar when charsReceived changes
  useEffect(() => {
    const progress = Math.min(charsReceived / expectedChars, 0.95);
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [charsReceived]);

  // Generate on mount
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    run();
  }, []);

  const run = async () => {
    if (!tripInput.destination) {
      setError('Trip details are missing. Please go back and fill in the form.');
      return;
    }

    setGenerating(true);
    setError(null);
    setCharsReceived(0);
    startTime.current = Date.now();

    console.log('[Generate] Starting itinerary generation for:', tripInput.destination);
    console.log('[Generate] Trip input:', JSON.stringify(tripInput, null, 2));

    try {
      const input = tripInput as TripInput;

      const itinerary = await generateItinerary(input, (chunk) => {
        if (chunk !== 'requesting') setCharsReceived(chunk.length);
      });

      const duration = ((Date.now() - startTime.current) / 1000).toFixed(1);
      console.log(`[Generate] Complete in ${duration}s. Days: ${itinerary.itinerary.length}`);

      // Animate progress to 100%
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }).start();

      const trip = {
        id: generateId(),
        userId: '',
        input,
        itinerary,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setCurrentTrip(trip);
      const { saveTrip } = await import('@/services/tripsService');
      await saveTrip(trip);
      router.replace('/itinerary/view');
    } catch (e) {
      const duration = ((Date.now() - startTime.current) / 1000).toFixed(1);
      console.error(`[Generate] Failed after ${duration}s:`, e);
      setError(normalizeError(e));
    } finally {
      setGenerating(false);
    }
  };

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>😕</Text>
          <Text style={styles.errorTitle}>Generation failed</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => { hasStarted.current = false; setError(null); run(); }}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
            <Text style={styles.backLinkText}>← Go back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Animated.Text style={[styles.logo, { opacity: pulseAnim }]}>faro</Animated.Text>

        <View style={styles.destinationBadge}>
          <Text style={styles.destinationText}>
            {tripInput.destination ?? 'Your trip'} · {tripInput.days} days
          </Text>
        </View>

        <Text style={styles.message}>{LOADING_MESSAGES[messageIndex]}</Text>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>

        <Text style={styles.hint}>
          Claude AI is crafting a personalised itinerary for you
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  logo: { fontSize: 52, fontWeight: '800', color: COLORS.primary, letterSpacing: -2, marginBottom: SPACING.xl },
  destinationBadge: {
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    marginBottom: SPACING.xl,
  },
  destinationText: { color: COLORS.text, fontWeight: '600', fontSize: 15 },
  message: {
    fontSize: 18,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
    minHeight: 28,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    backgroundColor: COLORS.surface,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  hint: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },
  errorContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  errorIcon: { fontSize: 48, marginBottom: SPACING.md },
  errorTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  errorMessage: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: SPACING.xl },
  retryBtn: { backgroundColor: COLORS.primary, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderRadius: 12, marginBottom: SPACING.md },
  retryText: { color: COLORS.text, fontWeight: '700', fontSize: 16 },
  backLink: { padding: SPACING.sm },
  backLinkText: { color: COLORS.textSecondary, fontSize: 15 },
});
