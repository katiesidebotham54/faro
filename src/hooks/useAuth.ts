import { useEffect, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store';
import {
  signInWithEmail,
  signUpWithEmail,
  verifyEmailOtp,
  resendVerificationEmail,
  sendPasswordResetEmail,
  resetPasswordWithOtp,
  changePassword,
  buildUserFromSupabaseSession,
  saveUser,
  clearUser,
} from '@/services/authService';
import { supabase, isSupabaseConfigured } from '@/services/supabase';
import { User } from '@/types';

export const useAuth = () => {
  const router = useRouter();
  const { setUser, setLoading, signOut: clearStore } = useAuthStore();

  // Listen for Supabase auth state changes (sign-in / sign-up)
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED')) {
          const user = buildUserFromSupabaseSession(session.user);
          await saveUser(user);
          setUser(user);
          // Only navigate on an actual sign-in action, not session restore
          if (event === 'SIGNED_IN') {
            router.replace('/(tabs)');
          }
        }
      },
    );

    return () => subscription.unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    setLoading(true);
    try {
      await signInWithEmail(email, password);
      return null; // success
    } catch (e: any) {
      return e?.message ?? 'Sign in failed';
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  const signUp = useCallback(async (email: string, password: string): Promise<string | null> => {
    setLoading(true);
    try {
      await signUpWithEmail(email, password);
      return null; // success — onAuthStateChange handles navigation
    } catch (e: any) {
      return e?.message ?? 'Sign up failed';
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  const signInAsGuest = useCallback(async () => {
    const guest: User = {
      id: 'guest',
      email: 'guest@faro.dev',
      name: 'Guest',
      authProvider: 'google',
      createdAt: new Date().toISOString(),
    };
    await saveUser(guest);
    setUser(guest);
    router.replace('/(tabs)');
  }, [setUser, router]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut().catch(() => null);
    }
    await clearUser();
    clearStore();
    router.replace('/(auth)/welcome');
  }, [clearStore, router]);

  const verifyEmail = useCallback(async (email: string, token: string): Promise<string | null> => {
    setLoading(true);
    try {
      await verifyEmailOtp(email, token);
      return null;
    } catch (e: any) {
      return e?.message ?? 'Verification failed';
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  const resendVerification = useCallback(async (email: string): Promise<string | null> => {
    try {
      await resendVerificationEmail(email);
      return null;
    } catch (e: any) {
      return e?.message ?? 'Could not resend code';
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<string | null> => {
    try {
      await sendPasswordResetEmail(email);
      return null;
    } catch (e: any) {
      return e?.message ?? 'Could not send reset email';
    }
  }, []);

  const resetPassword = useCallback(async (
    email: string,
    token: string,
    newPassword: string,
  ): Promise<string | null> => {
    setLoading(true);
    try {
      await resetPasswordWithOtp(email, token, newPassword);
      return null;
    } catch (e: any) {
      return e?.message ?? 'Reset failed';
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  const updatePassword = useCallback(async (newPassword: string): Promise<string | null> => {
    setLoading(true);
    try {
      await changePassword(newPassword);
      return null;
    } catch (e: any) {
      return e?.message ?? 'Could not update password';
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  return {
    signIn, signUp,
    verifyEmail, resendVerification,
    sendPasswordReset, resetPassword,
    updatePassword,
    signInAsGuest, signOut,
  };
};
