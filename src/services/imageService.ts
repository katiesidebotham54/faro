// ─── Unsplash image service ───────────────────────────────────────────────────
// Requires EXPO_PUBLIC_UNSPLASH_ACCESS_KEY in .env
// Free key: developers.unsplash.com → create app → Copy Access Key
// Free tier: 50 req/hr (demo), 5000/hr after approval
//
// All results are cached in-memory per session so the same destination
// is only fetched once regardless of how many components need it.

const UNSPLASH_BASE = 'https://api.unsplash.com';
const _cache = new Map<string, string | null>();

const accessKey = () => process.env.EXPO_PUBLIC_UNSPLASH_ACCESS_KEY ?? '';

export const isImageServiceConfigured = () => !!accessKey();

async function unsplashSearch(
  query: string,
  orientation: 'landscape' | 'squarish',
  size: 'regular' | 'small',
): Promise<string | null> {
  const key = `${query}::${size}`;
  if (_cache.has(key)) return _cache.get(key) ?? null;

  if (!accessKey()) { _cache.set(key, null); return null; }

  try {
    const url = `${UNSPLASH_BASE}/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=${orientation}&client_id=${accessKey()}`;
    const res = await fetch(url);
    if (!res.ok) { _cache.set(key, null); return null; }
    const data = await res.json();
    const imageUrl: string | null = data.results?.[0]?.urls?.[size] ?? null;
    _cache.set(key, imageUrl);
    return imageUrl;
  } catch {
    _cache.set(key, null);
    return null;
  }
}

// ─── Wikipedia thumbnail fallback (no API key required) ──────────────────────
const _wikiCache = new Map<string, string | null>();

async function wikithumbnail(city: string): Promise<string | null> {
  if (_wikiCache.has(city)) return _wikiCache.get(city) ?? null;
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(city)}&prop=pageimages&format=json&pithumbsize=1200&origin=*`;
    const res = await fetch(url);
    if (!res.ok) { _wikiCache.set(city, null); return null; }
    const data = await res.json();
    const pages = data?.query?.pages ?? {};
    const page = Object.values(pages)[0] as { thumbnail?: { source: string } } | undefined;
    const imageUrl = page?.thumbnail?.source ?? null;
    _wikiCache.set(city, imageUrl);
    return imageUrl;
  } catch {
    _wikiCache.set(city, null);
    return null;
  }
}

/** Full-size destination photo (landscape, ~1080px wide). */
export const fetchDestinationImage = async (destination: string): Promise<string | null> => {
  const city = destination.split(',')[0].trim();
  const unsplash = await unsplashSearch(`${city} travel destination`, 'landscape', 'regular');
  if (unsplash) return unsplash;
  return wikithumbnail(city);
};

/** Activity photo for video slides (~1080px, portrait preferred). */
export const fetchActivityImage = (activityName: string, _destination: string): Promise<string | null> => {
  return unsplashSearch(activityName, 'squarish', 'regular');
};
