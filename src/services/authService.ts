import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from './supabase';
import { User } from '@/types';

const STORAGE_KEY = '@faro/user';

// ─── Email / Password auth ────────────────────────────────────────────────────

export const signInWithEmail = async (email: string, password: string): Promise<void> => {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
};

export const signUpWithEmail = async (email: string, password: string): Promise<void> => {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const { error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
};

// ─── Email verification (OTP) ─────────────────────────────────────────────────

export const verifyEmailOtp = async (email: string, token: string): Promise<void> => {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
  if (error) throw error;
};

export const resendVerificationEmail = async (email: string): Promise<void> => {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) throw error;
};

// ─── Password reset (forgot password) ────────────────────────────────────────

export const sendPasswordResetEmail = async (email: string): Promise<void> => {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  // redirectTo omitted — template uses {{ .Token }} OTP, no link needed
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
};

// Verify the recovery OTP then immediately set the new password in one call
// so the session from verifyOtp is used before onAuthStateChange navigates away.
export const resetPasswordWithOtp = async (
  email: string,
  token: string,
  newPassword: string,
): Promise<void> => {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const { error: verifyError } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'recovery',
  });
  if (verifyError) throw verifyError;
  const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
  if (updateError) throw updateError;
};

// ─── Change password (logged-in user) ────────────────────────────────────────

export const changePassword = async (newPassword: string): Promise<void> => {
  if (!isSupabaseConfigured) throw new Error('Supabase not configured');
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
};

// ─── Session persistence ──────────────────────────────────────────────────────
export const saveUser = async (user: User): Promise<void> => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(user));
};

export const loadUser = async (): Promise<User | null> => {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as User) : null;
};

export const clearUser = async (): Promise<void> => {
  await AsyncStorage.removeItem(STORAGE_KEY);
};

// ─── Build User from Supabase session ────────────────────────────────────────
export const buildUserFromSupabaseSession = (supabaseUser: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, any>;
}): User => ({
  id: supabaseUser.id,
  email: supabaseUser.email ?? '',
  name: supabaseUser.user_metadata?.full_name
    ?? supabaseUser.user_metadata?.name
    ?? supabaseUser.email?.split('@')[0]
    ?? 'User',
  authProvider: 'google',
  createdAt: new Date().toISOString(),
});
