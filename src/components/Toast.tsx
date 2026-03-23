import { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '@/constants';

export type ToastType = 'error' | 'success' | 'info';

interface Props {
  message: string;
  type?: ToastType;
  duration?: number;
  onDismiss: () => void;
}

const BG: Record<ToastType, string> = {
  error: COLORS.error,
  success: COLORS.success,
  info: COLORS.primary,
};

export function Toast({ message, type = 'error', duration = 4000, onDismiss }: Props) {
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(duration - 400),
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => onDismiss());
  }, []);

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: BG[type], bottom: insets.bottom + SPACING.lg, opacity },
      ]}
    >
      <Text style={styles.message} numberOfLines={3}>{message}</Text>
      <TouchableOpacity onPress={onDismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={styles.dismiss}>✕</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 12,
    gap: SPACING.sm,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    zIndex: 9999,
  },
  message: { flex: 1, color: '#fff', fontSize: 14, fontWeight: '500', lineHeight: 20 },
  dismiss: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
