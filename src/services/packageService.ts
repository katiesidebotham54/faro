import { Trip } from '@/types';
import { generateNarrationScript } from '@/services/narrationService';
import { generateVoiceover, isElevenLabsConfigured } from '@/services/elevenlabsService';
import {
  submitReelRender,
  waitForRender,
  downloadVideo,
  isShotstackConfigured,
  MusicMood,
  ReelInput,
} from '@/services/shotstackService';
import { exportToPdf } from '@/services/exportService';
import { fetchDestinationImage, fetchActivityImage } from '@/services/imageService';
import { fetchDestinationVideo, fetchActivityVideo, isPexelsConfigured } from '@/services/videoService';

export interface PackageProgress {
  step: 'script' | 'images' | 'voiceover' | 'render' | 'download' | 'pdf' | 'done';
  message: string;
  pct: number; // 0-1
}

export interface PackageResult {
  videoUri: string | null;
  pdfUri: string | null;
  error?: string;
}

const INTRO_DURATION = 4;
const SLIDE_DURATION = 4.5;
const OUTRO_DURATION = 2.5;

function safeFilename(str: string): string {
  return str.replace(/[^a-z0-9]/gi, '_').replace(/__+/g, '_');
}

export async function generateTripPackage(
  trip: Trip,
  travelerNames: string[],
  musicMood: MusicMood,
  onProgress: (p: PackageProgress) => void,
): Promise<PackageResult> {
  const { input, itinerary } = trip;
  const safeDest = safeFilename(input.destination);
  const result: PackageResult = { videoUri: null, pdfUri: null };

  // ── Step 1: Narration script ──────────────────────────────────────────────
  onProgress({ step: 'script', message: 'Writing your story…', pct: 0.05 });
  let script = '';
  try {
    script = await generateNarrationScript(trip, travelerNames);
  } catch {
    script = '';
  }

  // ── Step 2: Gather images + videos ───────────────────────────────────────
  const useVideo = isPexelsConfigured();
  onProgress({
    step: 'images',
    message: useVideo ? 'Gathering cinematic footage…' : 'Gathering destination photos…',
    pct: 0.15,
  });

  const heroUrl = await fetchDestinationImage(input.destination);
  const heroVideoUrl = useVideo ? await fetchDestinationVideo(input.destination) : null;
  const FALLBACK =
    'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=720&q=80';

  // One highlight image + video per day (best non-transport activity)
  const dayAssets = await Promise.all(
    itinerary.itinerary.map(async day => {
      const act = day.activities.find(a => a.category !== 'transport');
      if (!act) return { imageUrl: FALLBACK, videoUrl: null };
      const [imageUrl, videoUrl] = await Promise.all([
        fetchActivityImage(act.name, input.destination),
        useVideo ? fetchActivityVideo(act.name, input.destination) : Promise.resolve(null),
      ]);
      return {
        imageUrl: imageUrl ?? heroUrl ?? FALLBACK,
        videoUrl: videoUrl ?? null,
      };
    }),
  );

  // Build slides
  const slides: ReelInput['slides'] = [];

  // Intro slide
  slides.push({
    imageUrl: heroUrl ?? FALLBACK,
    videoUrl: heroVideoUrl ?? undefined,
    title: input.destination,
    subtitle: `${input.startDate} · ${input.days} days`,
    duration: INTRO_DURATION,
  });

  // Day slides
  itinerary.itinerary.forEach((day, i) => {
    const highlights = day.activities
      .filter(a => a.category !== 'transport')
      .slice(0, 2)
      .map(a => a.name)
      .join(' · ');

    slides.push({
      imageUrl: dayAssets[i].imageUrl,
      videoUrl: dayAssets[i].videoUrl ?? undefined,
      title: `Day ${day.day}`,
      subtitle: highlights || day.date,
      duration: SLIDE_DURATION,
    });
  });

  // Outro slide
  slides.push({
    imageUrl: heroUrl ?? FALLBACK,
    videoUrl: heroVideoUrl ?? undefined,
    title: 'Adventure awaits',
    subtitle: travelerNames.length > 0 ? travelerNames.join(', ') : undefined,
    duration: OUTRO_DURATION,
  });

  // ── Step 3: Voiceover (optional) ─────────────────────────────────────────
  let voiceoverUrl: string | undefined;
  if (isElevenLabsConfigured() && script) {
    onProgress({ step: 'voiceover', message: 'Creating voiceover…', pct: 0.28 });
    const filename = `voiceover_${safeDest}_${Date.now()}.mp3`;
    const url = await generateVoiceover(script, filename);
    if (url) voiceoverUrl = url;
  }

  // ── Step 4: Submit render ─────────────────────────────────────────────────
  if (!isShotstackConfigured()) {
    result.error = 'Shotstack API key not configured';
    // Still generate PDF
    onProgress({ step: 'pdf', message: 'Generating itinerary PDF…', pct: 0.85 });
    const pdfResult = await exportToPdf(trip);
    result.pdfUri = pdfResult.success ? (pdfResult.uri ?? null) : null;
    onProgress({ step: 'done', message: 'PDF ready', pct: 1 });
    return result;
  }

  onProgress({ step: 'render', message: 'Submitting to Shotstack…', pct: 0.35 });

  const renderId = await submitReelRender({ slides, voiceoverUrl, musicMood });
  if (!renderId) {
    result.error = 'Failed to submit video render';
    return result;
  }

  // ── Step 5: Poll render ───────────────────────────────────────────────────
  onProgress({ step: 'render', message: 'Assembling your reel…', pct: 0.4 });

  const renderResult = await waitForRender(renderId, pct => {
    onProgress({
      step: 'render',
      message: 'Assembling your reel…',
      pct: 0.4 + pct * 0.4, // 40-80%
    });
  });

  if ('error' in renderResult) {
    result.error = renderResult.error;
    return result;
  }

  // ── Step 6: Download video ────────────────────────────────────────────────
  onProgress({ step: 'download', message: 'Downloading your reel…', pct: 0.82 });

  const videoFilename = `Faro_${safeDest}_Reel.mp4`;
  const videoUri = await downloadVideo(renderResult.url, videoFilename);
  result.videoUri = videoUri;

  // ── Step 7: Generate itinerary PDF ────────────────────────────────────────
  onProgress({ step: 'pdf', message: 'Generating itinerary PDF…', pct: 0.92 });

  const pdfResult = await exportToPdf(trip);
  result.pdfUri = pdfResult.success ? (pdfResult.uri ?? null) : null;

  onProgress({ step: 'done', message: 'Your package is ready!', pct: 1 });

  return result;
}
