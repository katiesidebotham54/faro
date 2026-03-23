import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store';
import { COLORS, SPACING } from '@/constants';

export default function Welcome() {
  const { signInWithGoogle, signInWithApple, signInAsGuest, googleReady, appleReady } = useAuth();
  const { isLoading } = useAuthStore();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.logo}>faro</Text>
        <Text style={styles.tagline}>AI-powered travel, personalized for you</Text>
      </View>

      <View style={styles.actions}>
        {isLoading ? (
          <ActivityIndicator color={COLORS.primary} size="large" />
        ) : (
          <>
            <TouchableOpacity
              style={[styles.button, !googleReady && styles.buttonDisabled]}
              onPress={signInWithGoogle}
              disabled={!googleReady}
              accessibilityLabel="Continue with Google"
            >
              <Text style={styles.buttonIcon}>G</Text>
              <Text style={styles.buttonText}>Continue with Google</Text>
            </TouchableOpacity>

            {Platform.OS === 'ios' && (
              <TouchableOpacity
                style={[styles.button, styles.buttonApple, !appleReady && styles.buttonDisabled]}
                onPress={signInWithApple}
                disabled={!appleReady}
                accessibilityLabel="Continue with Apple"
              >
                <Text style={styles.buttonIcon}></Text>
                <Text style={styles.buttonText}>Continue with Apple</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.guestButton}
              onPress={signInAsGuest}
              accessibilityLabel="Continue as Guest"
            >
              <Text style={styles.guestText}>Continue as Guest</Text>
            </TouchableOpacity>

            <Text style={styles.legal}>
              By continuing, you agree to our Terms of Service and Privacy Policy.
            </Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
    padding: SPACING.lg,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    fontSize: 64,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: -3,
  },
  tagline: {
    fontSize: 18,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    textAlign: 'center',
    lineHeight: 26,
  },
  actions: {
    gap: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  button: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  buttonApple: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    width: 24,
    textAlign: 'center',
  },
  buttonText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  guestButton: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  guestText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  legal: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.sm,
    lineHeight: 18,
  },
});
