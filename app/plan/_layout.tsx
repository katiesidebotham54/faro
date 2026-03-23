import { Stack } from 'expo-router';
import { TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants';

export default function PlanLayout() {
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
      <Stack.Screen name="step1" options={{ title: 'Where & When' }} />
      <Stack.Screen name="step2" options={{ title: 'Budget & Group' }} />
      <Stack.Screen name="step3" options={{ title: 'Your Style' }} />
    </Stack>
  );
}
