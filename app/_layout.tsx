import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAuthStore } from '@/store';
import { loadUser } from '@/services/authService';
import { useOffline } from '@/hooks/useOffline';
import { ErrorBoundary, ToastContainer } from '@/components';
import { COLORS } from '@/constants';

export default function RootLayout() {
  const { setUser, setLoading } = useAuthStore();
  useOffline(); // initializes network listener and trip caching

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const stored = await loadUser();
        if (stored) setUser(stored);
      } catch {
        // no stored session — stay on welcome
      } finally {
        setLoading(false);
      }
    })();
  }, []);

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
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: '', headerBackTitle: '' }} />
        <Stack.Screen name="legal/privacy" options={{ title: 'Privacy Policy' }} />
        <Stack.Screen name="legal/terms" options={{ title: 'Terms of Service' }} />
      </Stack>
      <ToastContainer />
    </SafeAreaProvider>
    </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
