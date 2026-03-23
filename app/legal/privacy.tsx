import { ScrollView, Text, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '@/constants';

const LAST_UPDATED = 'March 2026';

const sections = [
  {
    title: '1. Information We Collect',
    body: `We collect information you provide directly, including your name and email address when you sign in with Google or Apple. We also collect trip preferences and itinerary data you create within the app.

We automatically collect limited usage data to improve the app experience, including device type, operating system version, and crash reports. We do not collect precise location data beyond what you explicitly provide when describing your destination.`,
  },
  {
    title: '2. How We Use Your Information',
    body: `We use the information we collect to:
• Provide and personalize the Faro service
• Generate AI-powered travel itineraries via Anthropic's Claude API
• Save your trips and preferences across sessions
• Improve and debug the app

Your trip data is processed by Anthropic's API to generate itineraries. Anthropic's privacy policy applies to that processing. We do not sell your personal data to third parties.`,
  },
  {
    title: '3. Data Storage',
    body: `Trip data and preferences are stored locally on your device using AsyncStorage. If you are signed in, basic account information (name, email, provider) is stored locally to persist your session.

We do not currently operate a cloud database. Future versions may offer optional cloud sync with explicit user consent.`,
  },
  {
    title: '4. Third-Party Services',
    body: `Faro integrates with the following third-party services:
• Anthropic Claude API — for AI itinerary generation
• Google Maps — for map display and location data
• Expo AuthSession — for OAuth authentication with Google and Apple
• Amadeus Travel API — for flight and hotel data

Each service has its own privacy policy governing their data practices.`,
  },
  {
    title: '5. Data Retention',
    body: `Trip data is stored on your device until you delete the app or manually delete trips within the app. Account information is cleared when you sign out.`,
  },
  {
    title: '6. Children\'s Privacy',
    body: `Faro is not directed at children under 13. We do not knowingly collect personal information from children under 13. If you believe we have inadvertently collected such information, please contact us.`,
  },
  {
    title: '7. Your Rights',
    body: `You may delete your data at any time by signing out and uninstalling the app. For questions about your data or to exercise privacy rights under applicable law (including GDPR or CCPA), please contact us at privacy@faro.app.`,
  },
  {
    title: '8. Changes to This Policy',
    body: `We may update this Privacy Policy from time to time. We will notify you of significant changes within the app. Continued use of Faro after changes take effect constitutes acceptance of the updated policy.`,
  },
  {
    title: '9. Contact',
    body: `For privacy inquiries: privacy@faro.app`,
  },
];

export default function PrivacyPolicy() {
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Privacy Policy</Text>
        <Text style={styles.updated}>Last updated: {LAST_UPDATED}</Text>
        <Text style={styles.intro}>
          Faro ("we", "our", or "us") is committed to protecting your privacy. This policy explains how we collect, use, and share information when you use the Faro app.
        </Text>

        {sections.map(s => (
          <View key={s.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{s.title}</Text>
            <Text style={styles.sectionBody}>{s.body}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.xs },
  updated: { fontSize: 13, color: COLORS.textMuted, marginBottom: SPACING.lg },
  intro: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 22, marginBottom: SPACING.lg },
  section: { marginBottom: SPACING.lg },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  sectionBody: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
});
