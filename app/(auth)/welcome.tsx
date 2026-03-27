import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  TextInput, KeyboardAvoidingView, Platform, ScrollView, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store';
import { COLORS, FONTS, SPACING } from '@/constants';

export default function Welcome() {
  const { signIn, signUp, signInAsGuest } = useAuth();
  const { isLoading } = useAuthStore();
  const router = useRouter();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    setError(null);

    if (mode === 'signup') {
      const err = await signUp(email.trim(), password);
      if (err) { setError(err); return; }
      // Navigate to verification screen
      router.push({ pathname: '/(auth)/verify', params: { email: email.trim() } });
    } else {
      const err = await signIn(email.trim(), password);
      if (err) {
        // Guide unverified users to the verification screen
        if (err.toLowerCase().includes('confirm') || err.toLowerCase().includes('verif')) {
          router.push({ pathname: '/(auth)/verify', params: { email: email.trim() } });
        } else {
          setError(err);
        }
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.inner}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Hero */}
          <View style={styles.hero}>
            <Image
              source={require('../../branding/faro-logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
            <Text style={styles.tagline}>AI-powered travel, personalized for you</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Mode toggle */}
            <View style={styles.toggle}>
              <TouchableOpacity
                style={[styles.toggleBtn, mode === 'signin' && styles.toggleActive]}
                onPress={() => { setMode('signin'); setError(null); }}
              >
                <Text style={[styles.toggleText, mode === 'signin' && styles.toggleTextActive]}>
                  Sign In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, mode === 'signup' && styles.toggleActive]}
                onPress={() => { setMode('signup'); setError(null); }}
              >
                <Text style={[styles.toggleText, mode === 'signup' && styles.toggleTextActive]}>
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={COLORS.textMuted}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              returnKeyType="next"
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={COLORS.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />

            {mode === 'signin' && (
              <TouchableOpacity
                style={styles.forgotBtn}
                onPress={() => router.push('/(auth)/forgot-password')}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            {error && <Text style={styles.error}>{error}</Text>}

            {isLoading ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: SPACING.sm }} />
            ) : (
              <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
                <Text style={styles.submitText}>
                  {mode === 'signin' ? 'Sign In' : 'Create Account'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.guestBtn} onPress={signInAsGuest}>
              <Text style={styles.guestText}>Continue as Guest</Text>
            </TouchableOpacity>

            <Text style={styles.legal}>
              By continuing, you agree to our Terms of Service and Privacy Policy.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'space-between', padding: SPACING.lg },

  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: SPACING.xxl },
  logoImage: { width: 220, height: 80 },
  tagline: {
    fontSize: 16, color: COLORS.textSecondary, marginTop: SPACING.md,
    textAlign: 'center', lineHeight: 24, fontFamily: FONTS.medium,
  },

  form: { gap: SPACING.sm, paddingBottom: SPACING.md },

  toggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xs,
    overflow: 'hidden',
  },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  toggleActive: { backgroundColor: COLORS.primary },
  toggleText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary, fontFamily: FONTS.semiBold },
  toggleTextActive: { color: '#fff' },

  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: SPACING.md,
    color: COLORS.text,
    fontSize: 16,
    fontFamily: FONTS.regular,
  },

  error: { fontSize: 13, color: '#FF6B6B', textAlign: 'center' },

  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    padding: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '700', fontFamily: FONTS.bold },

  forgotBtn: { alignSelf: 'flex-end' },
  forgotText: { fontSize: 13, color: COLORS.accent, fontWeight: '600', fontFamily: FONTS.semiBold },

  guestBtn: { alignItems: 'center', paddingVertical: SPACING.sm },
  guestText: { color: COLORS.textSecondary, fontSize: 14, textDecorationLine: 'underline', fontFamily: FONTS.medium },

  legal: {
    fontSize: 12, color: COLORS.textMuted, textAlign: 'center',
    marginTop: SPACING.sm, lineHeight: 18, fontFamily: FONTS.regular,
  },
});
