import { useEffect, useCallback } from 'react';
import * as AuthSession from 'expo-auth-session';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store';
import {
  useGoogleAuth,
  useAppleAuth,
  buildUserFromGoogle,
  saveUser,
  clearUser,
  loadUser,
} from '@/services/authService';
import { User } from '@/types';

export const useAuth = () => {
  const router = useRouter();
  const { setUser, setLoading, signOut: clearStore } = useAuthStore();

  const { request: googleRequest, response: googleResponse, promptAsync: promptGoogle } = useGoogleAuth();
  const { request: appleRequest, response: appleResponse, promptAsync: promptApple } = useAppleAuth();

  // Restore session on mount
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const stored = await loadUser();
        if (stored) {
          setUser(stored);
          router.replace('/(tabs)');
        }
      } catch {
        // no stored session
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Handle Google response
  useEffect(() => {
    if (googleResponse?.type !== 'success') return;
    const { authentication } = googleResponse as AuthSession.TokenResponse & { authentication: AuthSession.TokenResponse | null };
    const token = (googleResponse as any).authentication?.accessToken;
    if (!token) return;

    (async () => {
      setLoading(true);
      try {
        const user = await buildUserFromGoogle(token);
        await saveUser(user);
        setUser(user);
        router.replace('/(tabs)');
      } catch (e) {
        console.error('Google auth error', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [googleResponse]);

  // Handle Apple response — name/email only on first sign-in
  useEffect(() => {
    if (appleResponse?.type !== 'success') return;
    const params = (appleResponse as any).params ?? {};

    const user: User = {
      id: params.sub ?? params.user ?? 'apple-' + Date.now(),
      email: params.email ?? '',
      name: params.name ?? 'Apple User',
      authProvider: 'apple',
      createdAt: new Date().toISOString(),
    };

    (async () => {
      setLoading(true);
      try {
        await saveUser(user);
        setUser(user);
        router.replace('/(tabs)');
      } finally {
        setLoading(false);
      }
    })();
  }, [appleResponse]);

  const signInWithGoogle = useCallback(async () => {
    await promptGoogle();
  }, [promptGoogle]);

  const signInWithApple = useCallback(async () => {
    await promptApple();
  }, [promptApple]);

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
    await clearUser();
    clearStore();
    router.replace('/(auth)/welcome');
  }, [clearStore, router]);

  return {
    signInWithGoogle,
    signInWithApple,
    signInAsGuest,
    signOut,
    googleReady: !!googleRequest,
    appleReady: !!appleRequest,
  };
};
