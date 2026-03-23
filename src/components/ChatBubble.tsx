import { View, Text, StyleSheet } from 'react-native';
import { ChatMessage } from '@/types';
import { COLORS, SPACING } from '@/constants';

interface Props {
  message: ChatMessage;
  isStreaming?: boolean;
}

export function ChatBubble({ message, isStreaming }: Props) {
  const isUser = message.role === 'user';

  return (
    <View style={[styles.row, isUser && styles.rowUser]}>
      {!isUser && (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>f</Text>
        </View>
      )}
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
        <Text style={[styles.text, isUser && styles.textUser]}>{message.content}</Text>
        {isStreaming && (
          <View style={styles.cursor} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  rowUser: { flexDirection: 'row-reverse' },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  avatarText: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  bubble: {
    maxWidth: '78%',
    borderRadius: 18,
    padding: SPACING.md,
  },
  bubbleUser: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  bubbleAssistant: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderBottomLeftRadius: 4,
  },
  text: { fontSize: 15, color: COLORS.text, lineHeight: 22 },
  textUser: { color: '#fff' },
  cursor: {
    width: 8,
    height: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 1,
    marginTop: 2,
    alignSelf: 'flex-start',
    opacity: 0.8,
  },
});
