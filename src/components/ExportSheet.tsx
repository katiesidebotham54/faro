import { useState } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Share, Alert,
} from 'react-native';
import { Trip } from '@/types';
import { COLORS, SPACING } from '@/constants';
import { sharePdf, generateShareText, exportToPdf } from '@/services/exportService';

interface Props {
  visible: boolean;
  trip: Trip;
  onClose: () => void;
}

type ExportOption = 'pdf' | 'text' | 'link';

export function ExportSheet({ visible, trip, onClose }: Props) {
  const [loading, setLoading] = useState<ExportOption | null>(null);

  const handlePdf = async () => {
    setLoading('pdf');
    try {
      const result = await sharePdf(trip);
      if (!result.success) {
        Alert.alert('Export failed', result.error ?? 'Could not generate PDF');
      }
    } finally {
      setLoading(null);
      onClose();
    }
  };

  const handleText = async () => {
    setLoading('text');
    try {
      const text = generateShareText(trip);
      await Share.share({ message: text, title: `${trip.input.destination} Itinerary` });
    } finally {
      setLoading(null);
      onClose();
    }
  };

  const handleSavePdf = async () => {
    setLoading('link');
    try {
      const result = await sharePdf(trip);
      if (!result.success) {
        Alert.alert('Save failed', result.error ?? 'Could not save PDF');
      }
    } finally {
      setLoading(null);
      onClose();
    }
  };

  const OPTIONS: Array<{
    key: ExportOption;
    icon: string;
    title: string;
    subtitle: string;
    action: () => void;
  }> = [
    {
      key: 'pdf',
      icon: '📄',
      title: 'Share as PDF',
      subtitle: 'Full itinerary with cover page, activities, and costs',
      action: handlePdf,
    },
    {
      key: 'text',
      icon: '💬',
      title: 'Share as Text',
      subtitle: 'Quick summary — great for sending via Messages or WhatsApp',
      action: handleText,
    },
    {
      key: 'link',
      icon: '💾',
      title: 'Save PDF to device',
      subtitle: 'Save a copy to your documents folder',
      action: handleSavePdf,
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.pill} />
        <Text style={styles.title}>Export Itinerary</Text>
        <Text style={styles.subtitle}>{trip.input.destination} · {trip.input.days} days</Text>

        <View style={styles.options}>
          {OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.option, loading === opt.key && styles.optionLoading]}
              onPress={opt.action}
              disabled={loading !== null}
            >
              <View style={styles.optionIcon}>
                <Text style={styles.optionIconText}>{opt.icon}</Text>
              </View>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{opt.title}</Text>
                <Text style={styles.optionSubtitle}>{opt.subtitle}</Text>
              </View>
              {loading === opt.key ? (
                <ActivityIndicator color={COLORS.primary} size="small" />
              ) : (
                <Text style={styles.chevron}>›</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.cancelBtn, loading !== null && styles.cancelBtnDisabled]}
          onPress={onClose}
          disabled={loading !== null}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#00000060' },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  pill: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center', marginBottom: SPACING.md,
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginBottom: SPACING.lg },
  options: { gap: SPACING.sm, marginBottom: SPACING.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionLoading: { opacity: 0.6 },
  optionIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  optionIconText: { fontSize: 22 },
  optionText: { flex: 1 },
  optionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  optionSubtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2, lineHeight: 17 },
  chevron: { fontSize: 22, color: COLORS.textMuted, fontWeight: '300' },
  cancelBtn: {
    padding: SPACING.md, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.border, alignItems: 'center',
  },
  cancelBtnDisabled: { opacity: 0.4 },
  cancelText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
});
