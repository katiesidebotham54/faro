import * as FileSystem from 'expo-file-system/legacy';

const SHOTSTACK_BASE = 'https://api.shotstack.io';
const shotEnv = () => process.env.EXPO_PUBLIC_SHOTSTACK_ENV ?? 'stage';
const apiKey = () => process.env.EXPO_PUBLIC_SHOTSTACK_API_KEY ?? '';

export const isShotstackConfigured = () => !!apiKey();

// Royalty-free music from unminus (used in Shotstack's official docs/examples)
export const MUSIC_MOODS = {
  adventure: 'https://shotstack-assets.s3-ap-southeast-2.amazonaws.com/music/unminus/berlin.mp3',
  relaxing: 'https://shotstack-assets.s3-ap-southeast-2.amazonaws.com/music/unminus/south.mp3',
  epic: 'https://shotstack-assets.s3-ap-southeast-2.amazonaws.com/music/unminus/fireworks.mp3',
} as const;

export type MusicMood = keyof typeof MUSIC_MOODS;

// Pan-only effects — no zoom so photos don't look stretched/cropped in portrait
const KEN_BURNS = ['slideLeft', 'slideRight', 'slideLeft', 'slideRight'] as const;

export interface SlideInput {
  imageUrl: string;
  videoUrl?: string; // Pexels HD video — used instead of imageUrl when available
  title: string;
  subtitle?: string;
  duration: number; // seconds
}

export interface ReelInput {
  slides: SlideInput[];
  voiceoverUrl?: string;
  musicMood: MusicMood;
}

export interface RenderStatus {
  status: 'queued' | 'fetching' | 'rendering' | 'saving' | 'done' | 'failed';
  url?: string;
  error?: string;
}

// ─── Build timeline ───────────────────────────────────────────────────────────

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildTimeline(input: ReelInput): object {
  const imageClips: object[] = [];
  const textClips: object[] = [];
  let t = 0;

  for (let i = 0; i < input.slides.length; i++) {
    const slide = input.slides[i];
    const effect = KEN_BURNS[i % KEN_BURNS.length];

    // Video or image clip — video gets no Ken Burns (motion already present)
    if (slide.videoUrl) {
      imageClips.push({
        asset: { type: 'video', src: slide.videoUrl, trim: 0, volume: 0 },
        start: t,
        length: slide.duration + 0.6,
        fit: 'cover',
        transition: { in: 'fade', out: 'fade' },
      });
    } else {
      imageClips.push({
        asset: { type: 'image', src: slide.imageUrl },
        start: t,
        length: slide.duration + 0.6,
        effect,
        transition: { in: 'fade', out: 'fade' },
      });
    }

    // Dark gradient at bottom for text readability
    textClips.push({
      asset: {
        type: 'html',
        html: '<div class="g"></div>',
        css: '*{margin:0;padding:0;box-sizing:border-box;}body{width:720px;height:480px;background:transparent;}.g{width:720px;height:480px;background:linear-gradient(to top,rgba(0,0,0,0.82) 0%,rgba(0,0,0,0.4) 55%,transparent 100%);}',
        width: 720,
        height: 480,
      },
      start: t,
      length: slide.duration + 0.5,
      position: 'bottom',
      offset: { x: 0, y: 0 },
    });

    // Text overlay — absolute positioned, reliable across Shotstack environments
    textClips.push({
      asset: {
        type: 'html',
        html: `<div class="box"><p class="t">${escapeHtml(slide.title)}</p>${slide.subtitle ? `<p class="s">${escapeHtml(slide.subtitle)}</p>` : ''}</div>`,
        css: '*{margin:0;padding:0;box-sizing:border-box;}body{width:720px;height:1280px;position:relative;overflow:hidden;background:transparent;}.box{position:absolute;bottom:0;left:0;right:0;padding:24px 36px 52px;}.t{color:#fff;font-family:Arial,Helvetica,sans-serif;font-size:52px;font-weight:900;line-height:1.2;margin-bottom:8px;text-shadow:0 2px 10px rgba(0,0,0,0.9);}.s{color:rgba(255,255,255,0.92);font-family:Arial,Helvetica,sans-serif;font-size:30px;font-weight:500;line-height:1.3;text-shadow:0 1px 6px rgba(0,0,0,0.8);}',
        width: 720,
        height: 1280,
      },
      start: t + 0.5,
      length: slide.duration - 0.2,
      position: 'center',
      transition: { in: 'fade', out: 'fade' },
    });

    t += slide.duration;
  }

  const totalDuration = t;

  const tracks: object[] = [
    { clips: imageClips },
    { clips: textClips },
  ];

  // Background music
  tracks.push({
    clips: [{
      asset: {
        type: 'audio',
        src: MUSIC_MOODS[input.musicMood],
        volume: input.voiceoverUrl ? 0.22 : 0.55,
        effect: 'fadeOut',
      },
      start: 0,
      length: totalDuration,
    }],
  });

  // Voiceover
  if (input.voiceoverUrl) {
    tracks.push({
      clips: [{
        asset: { type: 'audio', src: input.voiceoverUrl, volume: 1 },
        start: 0.8,
        length: totalDuration - 0.8,
      }],
    });
  }

  return {
    timeline: { background: '#000000', tracks },
    output: {
      format: 'mp4',
      resolution: 'hd',       // 1280px base
      aspectRatio: '9:16',    // → 720x1280 portrait (Instagram Reels / TikTok)
      fps: 25,
    },
  };
}

// ─── API calls ────────────────────────────────────────────────────────────────

export async function submitReelRender(input: ReelInput): Promise<string | null> {
  if (!isShotstackConfigured()) return null;

  try {
    const timeline = buildTimeline(input);
    const res = await fetch(`${SHOTSTACK_BASE}/${shotEnv()}/render`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(timeline),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error('[Shotstack] Submit failed:', err);
      return null;
    }

    const data = await res.json();
    return data?.response?.id ?? null;
  } catch (e) {
    console.error('[Shotstack] Submit error:', e);
    return null;
  }
}

export async function pollRender(renderId: string): Promise<RenderStatus> {
  try {
    const res = await fetch(
      `${SHOTSTACK_BASE}/${shotEnv()}/render/${renderId}`,
      { headers: { 'x-api-key': apiKey() } },
    );
    if (!res.ok) return { status: 'failed', error: 'Poll request failed' };

    const data = await res.json();
    const status = data?.response?.status as RenderStatus['status'];
    const url = data?.response?.url as string | undefined;
    return { status, url };
  } catch (e) {
    return { status: 'failed', error: String(e) };
  }
}

export async function waitForRender(
  renderId: string,
  onPct: (pct: number) => void,
): Promise<{ url: string } | { error: string }> {
  const INTERVAL = 5000;
  const MAX_POLLS = 72; // 6 minutes max

  const progressMap: Record<string, number> = {
    queued: 0.05,
    fetching: 0.2,
    rendering: 0.55,
    saving: 0.85,
  };

  for (let i = 0; i < MAX_POLLS; i++) {
    await new Promise(r => setTimeout(r, INTERVAL));
    const result = await pollRender(renderId);

    if (result.status === 'done' && result.url) return { url: result.url };
    if (result.status === 'failed') return { error: result.error ?? 'Render failed' };

    onPct(progressMap[result.status] ?? 0.1);
  }

  return { error: 'Render timed out after 6 minutes' };
}

/** Download rendered video to device, returns local file URI. */
export async function downloadVideo(
  videoUrl: string,
  filename: string,
): Promise<string | null> {
  try {
    const localPath = `${FileSystem.documentDirectory}${filename}`;
    const { uri } = await FileSystem.downloadAsync(videoUrl, localPath);
    return uri;
  } catch (e) {
    console.error('[Shotstack] Download error:', e);
    return null;
  }
}
