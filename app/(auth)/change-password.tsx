import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store';
import { COLORS, SPACING } from '@/constants';

export default function ChangePassword() {
  const router = useRouter();
  const { updatePassword } = useAuth();
  const { isLoading } = useAuthStore();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSave = async () => {
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setError(null);

    const err = await updatePassword(password);
    if (err) { setError(err); return; }
    setSuccess(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.inner}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="arrow-back" size={22} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Change Password</Text>
          <View style={{ width: 22 }} />
        </View>

        {success ? (
          <View style={styles.successWrap}>
            <Ionicons name="checkmark-circle" size={72} color="#4CAF50" />
            <Text style={styles.successTitle}>Password updated</Text>
            <Text style={styles.successSub}>Your password has been changed successfully.</Text>
            <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
              <Text style={styles.btnText}>Done</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.content}>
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
                autoFocus
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Confirm new password</Text>
              <TextInput
                style={styles.input}
                placeholder="Repeat new password"
                placeholderTextColor={COLORS.textMuted}
                value={confirm}
                onChangeText={t => { setConfirm(t); setError(null); }}
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />
            </View>

            {error && <Text style={styles.error}>{error}</Text>}

            {isLoading ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: SPACING.sm }} />
            ) : (
              <TouchableOpacity style={styles.btn} onPress={handleSave}>
                <Text style={styles.btnText}>Save password</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },

  content: { padding: SPACING.lg, gap: SPACING.md },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginLeft: 4 },

  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, padding: SPACING.md,
    color: COLORS.text, fontSize: 16,
  },
  error: { fontSize: 13, color: '#FF6B6B' },

  btn: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: SPACING.md, alignItems: 'center',
    marginTop: SPACING.xs,
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  successWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    gap: SPACING.md, padding: SPACING.xl,
  },
  successTitle: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  successSub: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22 },
});
