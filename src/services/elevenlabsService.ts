import * as FileSystem from 'expo-file-system/legacy';
import { supabase, isSupabaseConfigured } from '@/services/supabase';

const ELEVENLABS_BASE = 'https://api.elevenlabs.io/v1';

const apiKey = () => process.env.EXPO_PUBLIC_ELEVENLABS_API_KEY ?? '';
const voiceId = () =>
  process.env.EXPO_PUBLIC_ELEVENLABS_VOICE_ID ?? 'pNInz6obpgDQGcFmaJgB'; // Adam

export const isElevenLabsConfigured = () => !!apiKey();

/** True when voiceover can be generated AND uploaded for Shotstack to access. */
export const isVoiceoverAvailable = () => isElevenLabsConfigured() && isSupabaseConfigured;

/** Generate TTS audio, upload to Supabase Storage, return public URL. */
export async function generateVoiceover(
  text: string,
  filename: string,
): Promise<string | null> {
  if (!isElevenLabsConfigured() || !isSupabaseConfigured) return null;

  try {
    // 1. Call ElevenLabs TTS
    const res = await fetch(
      `${ELEVENLABS_BASE}/text-to-speech/${voiceId()}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey(),
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      },
    );

    if (!res.ok) return null;

    // 2. Save audio to local cache
    const arrayBuffer = await res.arrayBuffer();
    const base64 = bufferToBase64(arrayBuffer);
    const localPath = `${FileSystem.cacheDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(localPath, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // 3. Upload to Supabase Storage (bucket: trip-assets, must be public)
    const fileResponse = await fetch(localPath);
    const blob = await fileResponse.blob();

    const storagePath = `voiceovers/${filename}`;
    const { error } = await supabase.storage
      .from('trip-assets')
      .upload(storagePath, blob, { contentType: 'audio/mpeg', upsert: true });

    if (error) return null;

    const { data } = supabase.storage
      .from('trip-assets')
      .getPublicUrl(storagePath);

    return data.publicUrl ?? null;
  } catch {
    return null;
  }
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
