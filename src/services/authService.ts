import * as AuthSession from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '@/types';

const STORAGE_KEY = '@faro/user';

// ─── Google OAuth ────────────────────────────────────────────────────────────
const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '';

const googleDiscovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

export const useGoogleAuth = () => {
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'faro' });

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: GOOGLE_CLIENT_ID,
      scopes: ['openid', 'profile', 'email'],
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
    },
    googleDiscovery,
  );

  return { request, response, promptAsync };
};

// ─── Apple OAuth ─────────────────────────────────────────────────────────────
const appleDiscovery = {
  authorizationEndpoint: 'https://appleid.apple.com/auth/authorize',
  tokenEndpoint: 'https://appleid.apple.com/auth/token',
};

export const useAppleAuth = () => {
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'faro' });
  const nonce = Crypto.randomUUID();

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: process.env.EXPO_PUBLIC_APPLE_CLIENT_ID ?? '',
      scopes: ['name', 'email'],
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      extraParams: { nonce },
    },
    appleDiscovery,
  );

  return { request, response, promptAsync };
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

// ─── Build User from OAuth token response ────────────────────────────────────
export const buildUserFromGoogle = async (
  accessToken: string,
): Promise<User> => {
  const res = await fetch('https://www.googleapis.com/userinfo/v2/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('Failed to fetch Google user info');
  const data = await res.json();
  return {
    id: data.id,
    email: data.email,
    name: data.name,
    authProvider: 'google',
    createdAt: new Date().toISOString(),
  };
};
