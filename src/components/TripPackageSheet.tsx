import { useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Share,
  ActivityIndicator,
  DimensionValue,
} from 'react-native';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trip } from '@/types';
import { COLORS, FONTS, SPACING } from '@/constants';
import { LottieAnimation } from '@/components/LottieAnimation';
import {
  generateTripPackage,
  PackageProgress,
  PackageResult,
} from '@/services/packageService';
import {
  MusicMood,
  isShotstackConfigured,
} from '@/services/shotstackService';
import { isVoiceoverAvailable } from '@/services/elevenlabsService';
import { isPexelsConfigured } from '@/services/videoService';
import { sharePdf, generateShareText } from '@/services/exportService';

interface Props {
  visible: boolean;
  trip: Trip;
  onClose: () => void;
}

const MOOD_OPTIONS: { key: MusicMood; label: string; icon: string }[] = [
  { key: 'adventure', label: 'Adventure', icon: 'rocket-outline' },
  { key: 'relaxing', label: 'Relaxing', icon: 'leaf-outline' },
  { key: 'epic', label: 'Epic', icon: 'flame-outline' },
];

// ─── Constants used in info card ─────────────────────────────────────────────

const INTRO_DURATION = 4;
const SLIDE_DURATION = 4.5;
const OUTRO_DURATION = 2.5;

export function TripPackageSheet({ visible, trip, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [names, setNames] = useState('');
  const [mood, setMood] = useState<MusicMood>('adventure');
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState<PackageProgress | null>(null);
  const [result, setResult] = useState<PackageResult | null>(null);
  const [quickLoading, setQuickLoading] = useState<'pdf' | 'text' | null>(null);

  const reset = useCallback(() => {
    setGenerating(false);
    setProgress(null);
    setResult(null);
  }, []);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const handleGenerate = useCallback(async () => {
    const travelerNames = names
      .split(',')
      .map(n => n.trim())
      .filter(Boolean);

    setGenerating(true);
    setProgress(null);
    setResult(null);

    const res = await generateTripPackage(
      trip,
      travelerNames,
      mood,
      p => setProgress(p),
    );

    setGenerating(false);
    setResult(res);

    if (res.error && !res.videoUri && !res.pdfUri) {
      Alert.alert('Error', res.error);
    }
  }, [trip, names, mood]);

  const shareFile = useCallback(async (uri: string, mimeType: string, title: string) => {
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert('Sharing unavailable', 'Sharing is not supported on this device.');
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType,
        dialogTitle: title,
        UTI: mimeType === 'video/mp4' ? 'public.mpeg-4' : 'com.adobe.pdf',
      });
    } catch {
      Alert.alert('Error', 'Could not share file.');
    }
  }, []);

  const handleQuickPdf = useCallback(async () => {
    setQuickLoading('pdf');
    try {
      const result = await sharePdf(trip);
      if (!result.success) Alert.alert('Export failed', result.error ?? 'Could not generate PDF');
    } finally {
      setQuickLoading(null);
    }
  }, [trip]);

  const handleQuickText = useCallback(async () => {
    setQuickLoading('text');
    try {
      const text = generateShareText(trip);
      await Share.share({ message: text, title: `${trip.input.destination} Itinerary` });
    } finally {
      setQuickLoading(null);
    }
  }, [trip]);

  const isConfigured = isShotstackConfigured();
  const voiceoverAvailable = isVoiceoverAvailable();
  const videoEnabled = isPexelsConfigured();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Share & Export</Text>
            <Text style={styles.subtitle}>{trip.input.destination} · {trip.input.days} days</Text>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
            <Ionicons name="close" size={22} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Generating state ── */}
          {generating && progress && (
            <View style={styles.generatingWrap}>
              <LottieAnimation
                source={require('../../assets/animations/travel-loading.json')}
                size={160}
                loop
              />
              <Text style={styles.genMessage}>{progress.message}</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.round(progress.pct * 100)}%` as DimensionValue }]} />
              </View>
              <Text style={styles.genPct}>{Math.round(progress.pct * 100)}%</Text>
            </View>
          )}

          {/* ── Result state ── */}
          {result && !generating && (
            <View style={styles.resultWrap}>
              <LottieAnimation
                source={require('../../assets/animations/success.json')}
                size={120}
                loop={false}
              />
              <Text style={styles.resultTitle}>Package ready!</Text>
              {result.error && !result.videoUri && (
                <View style={styles.warnBanner}>
                  <Ionicons name="warning-outline" size={14} color={COLORS.warning} />
                  <Text style={styles.warnText}>{result.error}</Text>
                </View>
              )}

              <View style={styles.resultCards}>
                {result.videoUri && (
                  <View style={styles.resultCard}>
                    <View style={styles.resultCardLeft}>
                      <Ionicons name="videocam-outline" size={22} color={COLORS.accent} />
                      <View>
                        <Text style={styles.resultCardTitle}>Trip Reel</Text>
                        <Text style={styles.resultCardSub}>MP4 · 9:16 · Ready to share</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.downloadBtn}
                      onPress={() => shareFile(result.videoUri!, 'video/mp4', `${trip.input.destination} Reel`)}
                    >
                      <Ionicons name="share-outline" size={16} color="#fff" />
                      <Text style={styles.downloadBtnText}>Share</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {result.pdfUri && (
                  <View style={styles.resultCard}>
                    <View style={styles.resultCardLeft}>
                      <Ionicons name="document-text-outline" size={22} color={COLORS.primary} />
                      <View>
                        <Text style={styles.resultCardTitle}>Itinerary PDF</Text>
                        <Text style={styles.resultCardSub}>Full day-by-day breakdown</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={[styles.downloadBtn, { backgroundColor: COLORS.primary }]}
                      onPress={() => shareFile(result.pdfUri!, 'application/pdf', `${trip.input.destination} Itinerary`)}
                    >
                      <Ionicons name="share-outline" size={16} color="#fff" />
                      <Text style={styles.downloadBtnText}>Share</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              <TouchableOpacity style={styles.resetBtn} onPress={reset}>
                <Text style={styles.resetBtnText}>Generate again</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── Setup form ── */}
          {!generating && !result && (
            <>
              {/* Quick share section */}
              <Text style={styles.sectionLabel}>Quick Share</Text>
              <View style={styles.quickRow}>
                <TouchableOpacity
                  style={[styles.quickBtn, quickLoading !== null && styles.quickBtnDisabled]}
                  onPress={handleQuickPdf}
                  disabled={quickLoading !== null}
                >
                  {quickLoading === 'pdf' ? (
                    <ActivityIndicator color={COLORS.primary} size="small" />
                  ) : (
                    <Ionicons name="document-text-outline" size={20} color={COLORS.primary} />
                  )}
                  <Text style={styles.quickBtnTitle}>Share PDF</Text>
                  <Text style={styles.quickBtnSub}>Full itinerary with cover</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.quickBtn, quickLoading !== null && styles.quickBtnDisabled]}
                  onPress={handleQuickText}
                  disabled={quickLoading !== null}
                >
                  {quickLoading === 'text' ? (
                    <ActivityIndicator color={COLORS.secondary} size="small" />
                  ) : (
                    <Ionicons name="chatbubble-ellipses-outline" size={20} color={COLORS.secondary} />
                  )}
                  <Text style={styles.quickBtnTitle}>Share Text</Text>
                  <Text style={styles.quickBtnSub}>Quick summary for messages</Text>
                </TouchableOpacity>
              </View>

              {/* Divider */}
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerLabel}>CREATE A REEL</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Shotstack not configured warning */}
              {!isConfigured && (
                <View style={styles.warnBanner}>
                  <Ionicons name="warning-outline" size={14} color={COLORS.warning} />
                  <Text style={styles.warnText}>
                    Add EXPO_PUBLIC_SHOTSTACK_API_KEY to .env to enable video generation. PDF only for now.
                  </Text>
                </View>
              )}

              {/* What's included */}
              <View style={styles.includesRow}>
                <IncludeChip
                  icon={videoEnabled ? 'film-outline' : 'videocam-outline'}
                  label={videoEnabled ? 'Cinematic Video' : 'Photo Reel'}
                  color={videoEnabled ? COLORS.accent : COLORS.primary}
                />
                <IncludeChip icon="document-text-outline" label="Itinerary PDF" color={COLORS.primary} />
                <IncludeChip icon="musical-notes-outline" label="Music" color={COLORS.secondary} />
                <IncludeChip
                  icon={voiceoverAvailable ? 'mic-outline' : 'mic-off-outline'}
                  label={voiceoverAvailable ? 'Voiceover' : 'No Voiceover'}
                  color={voiceoverAvailable ? COLORS.success : COLORS.textMuted}
                />
              </View>
              {!voiceoverAvailable && (
                <View style={[styles.warnBanner, { marginTop: 0, marginBottom: SPACING.md }]}>
                  <Ionicons name="information-circle-outline" size={14} color={COLORS.textSecondary} />
                  <Text style={[styles.warnText, { color: COLORS.textSecondary }]}>
                    Add EXPO_PUBLIC_ELEVENLABS_API_KEY + Supabase to enable AI voiceover narration.
                  </Text>
                </View>
              )}

              {/* Names */}
              <Text style={styles.label}>Who's going?</Text>
              <TextInput
                style={styles.input}
                value={names}
                onChangeText={setNames}
                placeholder={`e.g. Sarah, Mike, Jake (${trip.input.travelers} traveler${trip.input.travelers !== 1 ? 's' : ''})`}
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="words"
              />
              <Text style={styles.hint}>Names will be used in the voiceover narration</Text>

              {/* Music mood */}
              <Text style={[styles.label, { marginTop: SPACING.lg }]}>Vibe</Text>
              <View style={styles.moodRow}>
                {MOOD_OPTIONS.map(opt => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[styles.moodChip, mood === opt.key && styles.moodChipActive]}
                    onPress={() => setMood(opt.key)}
                  >
                    <Ionicons
                      name={opt.icon as any}
                      size={16}
                      color={mood === opt.key ? '#fff' : COLORS.textSecondary}
                    />
                    <Text style={[styles.moodLabel, mood === opt.key && styles.moodLabelActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Video info */}
              <View style={styles.infoCard}>
                <Ionicons name="information-circle-outline" size={15} color={COLORS.textMuted} />
                <Text style={styles.infoText}>
                  Generates a {trip.input.days + 2} slide Ken Burns reel ({(INTRO_DURATION + trip.input.days * SLIDE_DURATION + OUTRO_DURATION).toFixed(0)}s) in 9:16 portrait format — perfect for Instagram Reels, TikTok, and Stories.
                </Text>
              </View>

              {/* Generate button */}
              <TouchableOpacity style={styles.generateBtn} onPress={handleGenerate}>
                <Ionicons name="film-outline" size={18} color="#fff" />
                <Text style={styles.generateBtnText}>Generate Package</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ─── Helper component ─────────────────────────────────────────────────────────

function IncludeChip({ icon, label, color }: { icon: string; label: string; color: string }) {
  return (
    <View style={[styles.includeChip, { backgroundColor: color + '18', borderColor: color + '40' }]}>
      <Ionicons name={icon as any} size={14} color={color} />
      <Text style={[styles.includeChipText, { color }]}>{label}</Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    paddingTop: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text, fontFamily: FONTS.extraBold },
  subtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  closeBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center', justifyContent: 'center',
  },

  scroll: { padding: SPACING.lg, paddingBottom: 48 },

  // ── Generating ──
  generatingWrap: { alignItems: 'center', paddingVertical: SPACING.xl },
  genMessage: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginTop: SPACING.md, fontFamily: FONTS.semiBold },
  progressTrack: {
    width: '100%', height: 4, backgroundColor: COLORS.surface,
    borderRadius: 2, overflow: 'hidden', marginTop: SPACING.lg,
  },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 2 },
  genPct: { fontSize: 12, color: COLORS.textMuted, marginTop: SPACING.sm },

  // ── Result ──
  resultWrap: { alignItems: 'center', paddingTop: SPACING.lg },
  resultTitle: {
    fontSize: 22, fontWeight: '800', color: COLORS.text,
    fontFamily: FONTS.extraBold, marginBottom: SPACING.lg,
  },
  resultCards: { width: '100%', gap: SPACING.sm, marginBottom: SPACING.lg },
  resultCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.surface, borderRadius: 14,
    padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border,
  },
  resultCardLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flex: 1 },
  resultCardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, fontFamily: FONTS.bold },
  resultCardSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 1 },
  downloadBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: COLORS.accent, paddingHorizontal: SPACING.md,
    paddingVertical: 8, borderRadius: 10,
  },
  downloadBtnText: { color: '#fff', fontSize: 13, fontWeight: '700', fontFamily: FONTS.bold },
  resetBtn: { padding: SPACING.sm, marginTop: SPACING.sm },
  resetBtnText: { fontSize: 14, color: COLORS.textMuted },

  // ── Quick share ──
  sectionLabel: {
    fontSize: 11, fontWeight: '800', color: COLORS.textMuted,
    textTransform: 'uppercase', letterSpacing: 1.5,
    marginBottom: SPACING.sm, fontFamily: FONTS.bold,
  },
  quickRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg },
  quickBtn: {
    flex: 1, alignItems: 'center', gap: 6,
    backgroundColor: COLORS.surface, borderRadius: 14,
    padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border,
  },
  quickBtnDisabled: { opacity: 0.5 },
  quickBtnTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text, fontFamily: FONTS.bold },
  quickBtnSub: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center', lineHeight: 15 },

  dividerRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerLabel: {
    fontSize: 10, fontWeight: '800', color: COLORS.textMuted,
    letterSpacing: 1.5, fontFamily: FONTS.bold,
  },

  // ── Form ──
  warnBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: COLORS.warning + '15',
    borderRadius: 10, padding: SPACING.md, marginBottom: SPACING.lg,
  },
  warnText: { flex: 1, fontSize: 13, color: COLORS.warning, lineHeight: 18 },

  includesRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg, flexWrap: 'wrap' },
  includeChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1,
  },
  includeChipText: { fontSize: 12, fontWeight: '700', fontFamily: FONTS.bold },

  label: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: SPACING.sm, fontFamily: FONTS.bold },
  input: {
    backgroundColor: COLORS.surface, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    color: COLORS.text, fontSize: 15, fontFamily: FONTS.regular,
  },
  hint: { fontSize: 12, color: COLORS.textMuted, marginTop: 5 },

  moodRow: { flexDirection: 'row', gap: SPACING.sm },
  moodChip: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: 12,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
  },
  moodChipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  moodLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONTS.semiBold },
  moodLabelActive: { color: '#fff' },

  infoCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: COLORS.surface, borderRadius: 12,
    padding: SPACING.md, marginTop: SPACING.lg,
    borderWidth: 1, borderColor: COLORS.border,
  },
  infoText: { flex: 1, fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },

  generateBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: COLORS.primary,
    paddingVertical: 16, borderRadius: 14, marginTop: SPACING.lg,
  },
  generateBtnText: { color: '#fff', fontSize: 17, fontWeight: '800', fontFamily: FONTS.extraBold },
});
