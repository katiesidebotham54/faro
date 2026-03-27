import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store';
import { COLORS, SPACING } from '@/constants';

export default function Verify() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const router = useRouter();
  const { verifyEmail, resendVerification } = useAuth();
  const { isLoading } = useAuthStore();

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  const handleVerify = async () => {
    if (code.trim().length < 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setError(null);
    const err = await verifyEmail(email, code.trim());
    if (err) setError(err);
    // on success, onAuthStateChange in useAuth navigates to /(tabs)
  };

  const handleResend = async () => {
    setResent(false);
    const err = await resendVerification(email);
    if (err) {
      setError(err);
    } else {
      setResent(true);
      setCode('');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.inner}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.content}>
          <View style={styles.iconWrap}>
            <Ionicons name="mail-outline" size={48} color={COLORS.primary} />
          </View>

          <Text style={styles.title}>Check your email</Text>
          <Text style={styles.subtitle}>
            We sent a 6-digit code to{'\n'}
            <Text style={styles.emailText}>{email}</Text>
          </Text>

          <TextInput
            style={styles.input}
            placeholder="000000"
            placeholderTextColor={COLORS.textMuted}
            value={code}
            onChangeText={t => { setCode(t.replace(/\D/g, '').slice(0, 6)); setError(null); }}
            keyboardType="number-pad"
            maxLength={6}
            autoFocus
            textAlign="center"
          />

          {error && <Text style={styles.error}>{error}</Text>}
          {resent && <Text style={styles.success}>Code resent — check your inbox.</Text>}

          {isLoading ? (
            <ActivityIndicator color={COLORS.primary} style={{ marginTop: SPACING.md }} />
          ) : (
            <TouchableOpacity
              style={[styles.btn, code.length < 6 && styles.btnDisabled]}
              onPress={handleVerify}
              disabled={code.length < 6}
            >
              <Text style={styles.btnText}>Verify Email</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.resendBtn} onPress={handleResend} disabled={isLoading}>
            <Text style={styles.resendText}>Didn't receive it? </Text>
            <Text style={[styles.resendText, styles.resendLink]}>Resend code</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner: { flex: 1, padding: SPACING.lg },
  back: { padding: SPACING.xs, alignSelf: 'flex-start' },

  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },

  iconWrap: {
    width: 80, height: 80,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.sm,
  },

  title: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22 },
  emailText: { color: COLORS.text, fontWeight: '600' },

  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: SPACING.md,
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 10,
    width: '60%',
    marginTop: SPACING.sm,
  },

  error: { fontSize: 13, color: '#FF6B6B', textAlign: 'center' },
  success: { fontSize: 13, color: '#4CAF50', textAlign: 'center' },

  btn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
    width: '100%',
  },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  resendBtn: { flexDirection: 'row', marginTop: SPACING.sm },
  resendText: { fontSize: 14, color: COLORS.textSecondary },
  resendLink: { color: COLORS.primary, fontWeight: '600' },
});
