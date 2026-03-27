import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/useAuth';
import { COLORS, SPACING } from '@/constants';

export default function ForgotPassword() {
  const router = useRouter();
  const { sendPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSend = async () => {
    if (!email.trim()) { setError('Enter your email address.'); return; }
    setError(null);
    setLoading(true);
    const err = await sendPasswordReset(email.trim());
    setLoading(false);
    if (err) { setError(err); return; }
    setSent(true);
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
            <Ionicons name="lock-closed-outline" size={48} color={COLORS.primary} />
          </View>

          <Text style={styles.title}>Forgot password?</Text>

          {sent ? (
            <>
              <Text style={styles.subtitle}>
                We sent a reset code to{'\n'}
                <Text style={styles.highlight}>{email}</Text>
              </Text>
              <TouchableOpacity
                style={styles.btn}
                onPress={() => router.replace({
                  pathname: '/(auth)/reset-password',
                  params: { email: email.trim() },
                })}
              >
                <Text style={styles.btnText}>Enter reset code</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.textBtn} onPress={handleSend} disabled={loading}>
                <Text style={styles.textBtnLabel}>Resend code</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.subtitle}>
                Enter the email you signed up with and we'll send you a reset code.
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={t => { setEmail(t); setError(null); }}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                returnKeyType="done"
                onSubmitEditing={handleSend}
                autoFocus
              />
              {error && <Text style={styles.error}>{error}</Text>}
              {loading ? (
                <ActivityIndicator color={COLORS.primary} style={{ marginTop: SPACING.md }} />
              ) : (
                <TouchableOpacity style={styles.btn} onPress={handleSend}>
                  <Text style={styles.btnText}>Send reset code</Text>
                </TouchableOpacity>
              )}
            </>
          )}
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
    width: 80, height: 80, borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  subtitle: {
    fontSize: 15, color: COLORS.textSecondary,
    textAlign: 'center', lineHeight: 22,
  },
  highlight: { color: COLORS.text, fontWeight: '600' },

  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, padding: SPACING.md,
    color: COLORS.text, fontSize: 16,
    width: '100%',
  },
  error: { fontSize: 13, color: '#FF6B6B', textAlign: 'center' },

  btn: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: SPACING.md, alignItems: 'center', width: '100%',
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  textBtn: { paddingVertical: SPACING.sm },
  textBtnLabel: { color: COLORS.primary, fontSize: 14, fontWeight: '600' },
});
