import { Stack } from 'expo-router';
import { TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants';

export default function ItineraryLayout() {
  return (
    <Stack
      screenOptions={({ navigation }) => ({
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerShadowVisible: false,
        headerBackTitle: '',
        contentStyle: { backgroundColor: COLORS.background },
        headerLeft: ({ canGoBack }) =>
          canGoBack ? (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{ paddingRight: 8 }}
            >
              <Ionicons name="chevron-back" size={26} color={COLORS.text} />
            </TouchableOpacity>
          ) : null,
      })}
    >
      <Stack.Screen name="generate" options={{ headerShown: false }} />
      <Stack.Screen name="view" options={{ headerShown: false }} />
      <Stack.Screen name="chat" options={{ title: 'Refine with AI' }} />
      <Stack.Screen name="map" options={{ title: 'Map View' }} />
      <Stack.Screen name="calendar" options={{ title: 'Calendar' }} />
    </Stack>
  );
}
