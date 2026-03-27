// ─── Pexels Videos API ────────────────────────────────────────────────────────
// Requires EXPO_PUBLIC_PEXELS_API_KEY in .env
// Free tier: 200 req/hr, 20,000/month — more than enough for reel generation
// Docs: https://www.pexels.com/api/documentation/#videos-search

const PEXELS_BASE = 'https://api.pexels.com/videos';
const _cache = new Map<string, string | null>();

const apiKey = () => process.env.EXPO_PUBLIC_PEXELS_API_KEY ?? '';

export const isPexelsConfigured = () => !!apiKey();

/** Pick the best HD portrait MP4 file from Pexels video files array. */
function pickVideoFile(files: Array<{ quality: string; width: number; height: number; link: string }>): string | null {
  // Prefer hd portrait (height > width), fall back to any hd, then sd
  const portrait = files.filter(f => f.height > f.width);
  const hd = portrait.filter(f => f.quality === 'hd') ?? files.filter(f => f.quality === 'hd');
  if (hd.length > 0) return hd[0].link;
  const sd = portrait.filter(f => f.quality === 'sd') ?? files.filter(f => f.quality === 'sd');
  if (sd.length > 0) return sd[0].link;
  return files[0]?.link ?? null;
}

async function pexelsSearch(query: string): Promise<string | null> {
  const cacheKey = query;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey) ?? null;

  if (!apiKey()) { _cache.set(cacheKey, null); return null; }

  try {
    const url = `${PEXELS_BASE}/search?query=${encodeURIComponent(query)}&per_page=5&orientation=portrait`;
    const res = await fetch(url, {
      headers: { Authorization: apiKey() },
    });
    if (!res.ok) { _cache.set(cacheKey, null); return null; }

    const data = await res.json();
    const videos: Array<{ video_files: Array<{ quality: string; width: number; height: number; link: string }> }> =
      data?.videos ?? [];

    for (const video of videos) {
      const link = pickVideoFile(video.video_files ?? []);
      if (link) {
        _cache.set(cacheKey, link);
        return link;
      }
    }

    _cache.set(cacheKey, null);
    return null;
  } catch {
    _cache.set(cacheKey, null);
    return null;
  }
}

/** Portrait cinematic video for a destination (hero / intro / outro slides). */
export const fetchDestinationVideo = (destination: string): Promise<string | null> => {
  const city = destination.split(',')[0].trim();
  return pexelsSearch(`${city} travel`);
};

/** Portrait cinematic video for an activity. */
export const fetchActivityVideo = (activityName: string, destination: string): Promise<string | null> => {
  const city = destination.split(',')[0].trim();
  return pexelsSearch(`${activityName} ${city}`);
};
