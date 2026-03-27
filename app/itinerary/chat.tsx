import { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, FlatList, Text, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTripStore } from '@/store';
import { refineItinerary } from '@/services/aiService';
import { normalizeError } from '@/services/errorService';
import { ChatBubble, TypingIndicator, ChatInput, OfflineBanner } from '@/components';
import { ChatMessage } from '@/types';
import { generateId } from '@/utils';
import { COLORS, SPACING } from '@/constants';

const SUGGESTION_PROMPTS = [
  'Add a food market on day 1',
  'Make day 2 more relaxed',
  'Replace the most expensive activity',
  'Add an evening activity on the last day',
];

export default function ChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentTrip, chatHistory, addChatMessage, updateItinerary, isOnline } = useTripStore();
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (chatHistory.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [chatHistory.length, streamingContent]);

  const handleSend = useCallback(
    async (text: string) => {
      if (!currentTrip || isLoading || !isOnline) return;

      const userMsg: ChatMessage = {
        id: generateId(),
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
      };
      addChatMessage(userMsg);
      setIsLoading(true);
      setStreamingContent('');

      try {
        const updated = await refineItinerary(
          currentTrip.itinerary,
          text,
          chatHistory,
          chunk => setStreamingContent(chunk.slice(0, 120) + '…'),
        );

        updateItinerary(updated);
        setStreamingContent('');

        const assistantMsg: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: buildConfirmationMessage(text, updated),
          timestamp: new Date().toISOString(),
        };
        addChatMessage(assistantMsg);
      } catch (e) {
        const errMsg: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: normalizeError(e),
          timestamp: new Date().toISOString(),
        };
        addChatMessage(errMsg);
        setStreamingContent('');
      } finally {
        setIsLoading(false);
      }
    },
    [currentTrip, isLoading, chatHistory, addChatMessage, updateItinerary],
  );

  if (!currentTrip) {
    return (
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No itinerary to refine. Plan a trip first.</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const allMessages: (ChatMessage | 'streaming')[] = [
    ...chatHistory,
    ...(isLoading ? ['streaming' as const] : []),
  ];

  return (
    <KeyboardAvoidingView
      style={styles.kav}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 44 : 0}
    >
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        {!isOnline && <OfflineBanner />}
        {/* Trip context banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            ✏️  Refining: <Text style={styles.bannerDest}>{currentTrip.input.destination}</Text>
            {' · '}{currentTrip.itinerary.itinerary.length} days
          </Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.viewLink}>View itinerary →</Text>
          </TouchableOpacity>
        </View>

        {/* Message list */}
        {chatHistory.length === 0 && !isLoading ? (
          <View style={styles.emptyChat}>
            <Text style={styles.emptyChatTitle}>What would you like to change?</Text>
            <Text style={styles.emptyChatSub}>
              Tell Faro how to update your itinerary in plain English.
            </Text>
            <View style={styles.suggestions}>
              {SUGGESTION_PROMPTS.map(p => (
                <TouchableOpacity key={p} style={styles.suggestion} onPress={() => handleSend(p)}>
                  <Text style={styles.suggestionText}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={allMessages}
            keyExtractor={(item, i) => (item === 'streaming' ? 'streaming' : item.id)}
            renderItem={({ item }) =>
              item === 'streaming' ? (
                <TypingIndicator />
              ) : (
                <ChatBubble message={item} />
              )
            }
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
          />
        )}

        <ChatInput onSend={handleSend} isLoading={isLoading} disabled={!isOnline} />
      </View>
    </KeyboardAvoidingView>
  );
}

function buildConfirmationMessage(userRequest: string, itinerary: { itinerary: unknown[] }): string {
  const totalActivities = (itinerary.itinerary as Array<{ activities: unknown[] }>)
    .reduce((s, d) => s + d.activities.length, 0);
  return `Done! I've updated your itinerary based on your request. The trip now has ${totalActivities} activities across ${itinerary.itinerary.length} days. Tap "View itinerary →" to see the changes.`;
}

const styles = StyleSheet.create({
  kav: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  bannerText: { fontSize: 13, color: COLORS.textSecondary },
  bannerDest: { fontWeight: '700', color: COLORS.text },
  viewLink: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  messageList: { paddingTop: SPACING.lg, paddingBottom: SPACING.md },
  emptyChat: {
    flex: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChatTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  emptyChatSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
    lineHeight: 21,
  },
  suggestions: { gap: SPACING.sm, width: '100%' },
  suggestion: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.md,
  },
  suggestionText: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  emptyText: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.lg },
  backBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  backBtnText: { color: COLORS.text, fontWeight: '700' },
});
