import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS } from '@/constants';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<string, { active: IoniconsName; inactive: IoniconsName }> = {
  index: { active: 'compass', inactive: 'compass-outline' },
  trips: { active: 'map', inactive: 'map-outline' },
  travel: { active: 'airplane', inactive: 'airplane-outline' },
  community: { active: 'people', inactive: 'people-outline' },
  profile: { active: 'person', inactive: 'person-outline' },
};

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.primary + '40',
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: { fontFamily: FONTS.semiBold, fontSize: 10 },
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontFamily: FONTS.bold },
        headerShadowVisible: false,
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name];
          const name = icons ? (focused ? icons.active : icons.inactive) : 'ellipse-outline';
          return <Ionicons name={name} size={size} color={color} />;
        },
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Discover', tabBarLabel: 'Discover' }} />
      <Tabs.Screen name="trips" options={{ title: 'My Trips', tabBarLabel: 'Trips' }} />
      <Tabs.Screen name="travel" options={{ title: 'Travel', tabBarLabel: 'Travel' }} />
      <Tabs.Screen name="community" options={{ title: 'Community', tabBarLabel: 'Community' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarLabel: 'Profile' }} />
    </Tabs>
  );
}
