import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
} from '@expo-google-fonts/poppins';
import { useAuthStore } from '@/store';
import { loadUser, saveUser, buildUserFromSupabaseSession } from '@/services/authService';
import { supabase, isSupabaseConfigured } from '@/services/supabase';
import { useOffline } from '@/hooks/useOffline';
import { ErrorBoundary, ToastContainer } from '@/components';
import { COLORS } from '@/constants';

export default function RootLayout() {
  const { setUser, setLoading } = useAuthStore();
  useOffline(); // initializes network listener and trip caching

  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        // Restore local user object first (fast, no network)
        const stored = await loadUser();
        if (stored) setUser(stored);

        // Initialize Supabase session from AsyncStorage so JWT is available
        // for all subsequent RLS-protected writes (profiles, storage, etc.)
        if (isSupabaseConfigured) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const user = buildUserFromSupabaseSession(session.user);
            await saveUser(user);
            setUser(user);
          }
        }
      } catch {
        // no stored session — stay on welcome
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <ErrorBoundary>
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={COLORS.background} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
          headerTitleStyle: { fontWeight: 'bold' },
          headerBackTitle: '',
          contentStyle: { backgroundColor: COLORS.background },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/verify" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/forgot-password" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/reset-password" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/change-password" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: '', headerBackTitle: '' }} />
        <Stack.Screen name="itinerary" options={{ headerShown: false }} />
        <Stack.Screen name="plan" options={{ headerShown: false }} />
        <Stack.Screen name="legal/privacy" options={{ title: 'Privacy Policy' }} />
        <Stack.Screen name="legal/terms" options={{ title: 'Terms of Service' }} />
        <Stack.Screen name="profile/edit" options={{ headerShown: false }} />
        <Stack.Screen name="profile/preferences" options={{ headerShown: false }} />
        <Stack.Screen name="profile/places" options={{ headerShown: false }} />
      </Stack>
      <ToastContainer />
    </SafeAreaProvider>
    </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
