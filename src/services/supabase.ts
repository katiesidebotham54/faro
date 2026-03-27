import { createClient, SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = !!supabaseUrl && !!supabaseAnonKey;

let _client: SupabaseClient | null = null;

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (!_client) {
      if (!isSupabaseConfigured) {
        return () => Promise.resolve({ data: null, error: new Error('Supabase not configured') });
      }
      _client = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,       // store JWT in AsyncStorage so auth.uid() survives restarts
          storage: AsyncStorage,
          autoRefreshToken: true,
          detectSessionInUrl: false,  // React Native has no URL bar
        },
      });
    }
    const value = (_client as any)[prop];
    return typeof value === 'function' ? value.bind(_client) : value;
  },
});
