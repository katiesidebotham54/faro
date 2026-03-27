import { TripInput, Itinerary, ItineraryDay, Activity, ChatMessage } from '@/types';
import { generateId } from '@/utils';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.0.21:3001';

// ─── HTTP helper (SSE streaming) ──────────────────────────────────────────────

const serverPost = (
  path: string,
  body: object,
  onDelta?: (accumulatedText: string) => void,
): Promise<{ text: string }> => {
  const url = `${SERVER_URL}${path}`;
  console.log(`[AI] POST ${url}`);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.timeout = 300000; // 5 min hard cap — streaming keeps connection alive

    let processed = 0;   // bytes of responseText already parsed
    let lineBuffer = '';  // partial SSE line between onprogress calls
    let accumulated = ''; // full text built from deltas

    const parseLine = (line: string) => {
      if (!line.startsWith('data: ')) return;
      try {
        const evt = JSON.parse(line.slice(6)) as Record<string, unknown>;
        if (typeof evt.delta === 'string') {
          accumulated += evt.delta;
          onDelta?.(accumulated);
        }
      } catch { /* ignore malformed lines */ }
    };

    // Fire as chunks arrive — keeps connection alive + gives real-time progress
    xhr.onprogress = () => {
      const newData = xhr.responseText.slice(processed);
      processed = xhr.responseText.length;

      lineBuffer += newData;
      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop() ?? ''; // last element may be an incomplete line
      for (const line of lines) parseLine(line.trim());
    };

    xhr.onload = () => {
      // Flush any remaining buffered line
      if (lineBuffer.trim()) parseLine(lineBuffer.trim());

      console.log(`[AI] ${path} → HTTP ${xhr.status}`);

      if (xhr.status >= 200 && xhr.status < 300) {
        // Find the terminal {done, text} event for the canonical full text
        let finalText = accumulated;
        for (const line of xhr.responseText.split('\n')) {
          if (!line.startsWith('data: ')) continue;
          try {
            const evt = JSON.parse(line.slice(6)) as Record<string, unknown>;
            if (evt.error) { reject(new Error(`Claude error: ${evt.error}`)); return; }
            if (evt.done && typeof evt.text === 'string') finalText = evt.text;
          } catch { /* skip */ }
        }
        resolve({ text: finalText });
      } else {
        // Non-SSE error response (e.g. 400 before headers are set)
        const msg = (() => { try { return (JSON.parse(xhr.responseText) as { error: string }).error; } catch { return xhr.responseText; } })();
        reject(new Error(`Server error ${xhr.status}: ${msg}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error — is the dev server running?'));
    xhr.ontimeout = () => reject(new Error('Request timed out after 5 min'));

    xhr.send(JSON.stringify(body));
  });
};

// ─── Schema validation ────────────────────────────────────────────────────────

const validateAndNormalise = (raw: unknown): Itinerary => {
  if (typeof raw !== 'object' || raw === null) throw new Error('Response is not an object');
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.itinerary)) throw new Error('Missing itinerary array');

  const itinerary: ItineraryDay[] = obj.itinerary.map((day: unknown, di: number) => {
    const d = day as Record<string, unknown>;
    if (!Array.isArray(d.activities)) throw new Error(`Day ${di + 1} missing activities`);

    const activities: Activity[] = d.activities.map((act: unknown) => {
      const a = act as Record<string, unknown>;
      const loc = (a.location ?? {}) as Record<string, unknown>;
      return {
        id: String(a.id ?? generateId()),
        time: String(a.time ?? '09:00'),
        name: String(a.name ?? 'Activity'),
        description: String(a.description ?? ''),
        location: {
          name: String(loc.name ?? ''),
          lat: Number(loc.lat ?? 0),
          lng: Number(loc.lng ?? 0),
        },
        duration: Number(a.duration ?? 60),
        travelMinutes: Number(a.travelMinutes ?? 0),
        category: (['sightseeing', 'food', 'transport', 'accommodation', 'activity'].includes(String(a.category))
          ? a.category
          : 'activity') as Activity['category'],
        cost: Number(a.cost ?? 0),
      };
    });

    return {
      day: Number(d.day ?? di + 1),
      date: String(d.date ?? ''),
      activities,
    };
  });

  return { itinerary };
};

// Parses {"changes":[...affected days...]} and merges into original itinerary
const validateAndMergeChanges = (raw: unknown, original: Itinerary): Itinerary => {
  if (typeof raw !== 'object' || raw === null) throw new Error('Response is not an object');
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.changes)) throw new Error('Missing changes array');

  const changedDays: ItineraryDay[] = obj.changes.map((day: unknown, di: number) => {
    const d = day as Record<string, unknown>;
    if (!Array.isArray(d.activities)) throw new Error(`Changed day ${di + 1} missing activities`);

    const activities: Activity[] = d.activities.map((act: unknown) => {
      const a = act as Record<string, unknown>;
      const loc = (a.location ?? {}) as Record<string, unknown>;
      return {
        id: String(a.id ?? generateId()),
        time: String(a.time ?? '09:00'),
        name: String(a.name ?? 'Activity'),
        description: String(a.description ?? ''),
        location: {
          name: String(loc.name ?? ''),
          lat: Number(loc.lat ?? 0),
          lng: Number(loc.lng ?? 0),
        },
        duration: Number(a.duration ?? 60),
        travelMinutes: Number(a.travelMinutes ?? 0),
        category: (['sightseeing', 'food', 'transport', 'accommodation', 'activity'].includes(String(a.category))
          ? a.category
          : 'activity') as Activity['category'],
        cost: Number(a.cost ?? 0),
      };
    });

    return { day: Number(d.day ?? di + 1), date: String(d.date ?? ''), activities };
  });

  // Replace only the days that changed; keep all others intact
  const merged = original.itinerary.map(day => {
    const change = changedDays.find(c => c.day === day.day);
    return change ?? day;
  });

  return { itinerary: merged };
};

const parseJSON = (text: string): unknown => {
  const cleaned = text.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim();
  return JSON.parse(cleaned);
};

// ─── Public API ───────────────────────────────────────────────────────────────

export const generateItinerary = async (
  input: TripInput,
  onProgress?: (chunk: string) => void,
): Promise<Itinerary> => {
  onProgress?.('requesting');
  const { text } = await serverPost('/api/generate', { input }, onProgress);
  return validateAndNormalise(parseJSON(text));
};

export const refineItinerary = async (
  itinerary: Itinerary,
  userMessage: string,
  history: ChatMessage[],
  onProgress?: (chunk: string) => void,
): Promise<Itinerary> => {
  const { text } = await serverPost('/api/refine', { itinerary, userMessage, history }, onProgress);
  const parsed = parseJSON(text);
  // Try changes-only format first; fall back to full itinerary format
  try {
    return validateAndMergeChanges(parsed, itinerary);
  } catch {
    return validateAndNormalise(parsed);
  }
};
