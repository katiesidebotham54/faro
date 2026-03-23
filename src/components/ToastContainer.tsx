import { View, StyleSheet } from 'react-native';
import { useToastStore } from '@/hooks/useToast';
import { Toast } from './Toast';

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();

  if (toasts.length === 0) return null;

  // Show only the most recent toast to avoid stacking
  const toast = toasts[toasts.length - 1];

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <Toast
        key={toast.id}
        message={toast.message}
        type={toast.type}
        duration={toast.duration}
        onDismiss={() => dismiss(toast.id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
});
