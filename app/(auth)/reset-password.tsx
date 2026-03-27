import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  TextInput, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store';
import { COLORS, SPACING } from '@/constants';

export default function ResetPassword() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const router = useRouter();
  const { resetPassword } = useAuth();
  const { isLoading } = useAuthStore();

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleReset = async () => {
    if (code.trim().length < 6) { setError('Enter the 6-digit code.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }

    setError(null);
    const err = await resetPassword(email, code.trim(), password);
    if (err) { setError(err); return; }
    setSuccess(true);
    // onAuthStateChange in useAuth handles navigation to tabs after session is set
  };

  if (success) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.successWrap}>
          <Ionicons name="checkmark-circle" size={72} color="#4CAF50" />
          <Text style={styles.successTitle}>Password updated!</Text>
          <Text style={styles.successSub}>You're now signed in with your new password.</Text>
        </View>
      </SafeAreaView>
    );
  }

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
          <TouchableOpacity style={styles.back} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={COLORS.text} />
          </TouchableOpacity>

          <View style={styles.content}>
            <View style={styles.iconWrap}>
              <Ionicons name="key-outline" size={48} color={COLORS.primary} />
            </View>

            <Text style={styles.title}>Reset password</Text>
            <Text style={styles.subtitle}>
              Enter the code sent to{' '}
              <Text style={styles.highlight}>{email}</Text>
              {' '}and choose a new password.
            </Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Reset code</Text>
              <TextInput
                style={[styles.input, styles.codeInput]}
                placeholder="000000"
                placeholderTextColor={COLORS.textMuted}
                value={code}
                onChangeText={t => { setCode(t.replace(/\D/g, '').slice(0, 6)); setError(null); }}
                keyboardType="number-pad"
                maxLength={6}
                textAlign="center"
                autoFocus
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>New password</Text>
              <TextInput
                style={styles.input}
                placeholder="Min. 6 characters"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={t => { setPassword(t); setError(null); }}
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Confirm password</Text>
              <TextInput
                style={styles.input}
                placeholder="Repeat new password"
                placeholderTextColor={COLORS.textMuted}
                value={confirm}
                onChangeText={t => { setConfirm(t); setError(null); }}
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={handleReset}
              />
            </View>

            {error && <Text style={styles.error}>{error}</Text>}

            {isLoading ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: SPACING.sm }} />
            ) : (
              <TouchableOpacity style={styles.btn} onPress={handleReset}>
                <Text style={styles.btnText}>Set new password</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner: { flex: 1 },
  scroll: { flexGrow: 1, padding: SPACING.lg },
  back: { padding: SPACING.xs, alignSelf: 'flex-start', marginBottom: SPACING.md },

  content: { alignItems: 'center', gap: SPACING.md },

  iconWrap: {
    width: 80, height: 80, borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22 },
  highlight: { color: COLORS.text, fontWeight: '600' },

  fieldGroup: { width: '100%', gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginLeft: 4 },

  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, padding: SPACING.md,
    color: COLORS.text, fontSize: 16,
    width: '100%',
  },
  codeInput: { fontSize: 28, fontWeight: '700', letterSpacing: 10 },

  error: { fontSize: 13, color: '#FF6B6B', textAlign: 'center' },

  btn: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: SPACING.md, alignItems: 'center', width: '100%',
    marginTop: SPACING.xs,
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  successWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md, padding: SPACING.xl },
  successTitle: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  successSub: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22 },
});
