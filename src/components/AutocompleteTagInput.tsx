import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, StyleProp, ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '@/constants';

interface Props {
  label: string;
  tags: string[];
  onChange: (tags: string[]) => void;
  suggestions: string[];
  placeholder?: string;
  hint?: string;
  maxSuggestions?: number;
  style?: StyleProp<ViewStyle>;
}

export function AutocompleteTagInput({
  label, tags, onChange, suggestions,
  placeholder = 'Type to search…', hint, maxSuggestions = 5, style,
}: Props) {
  const [input, setInput] = useState('');
  const [focused, setFocused] = useState(false);

  const filtered = focused && input.trim().length > 0
    ? suggestions
        .filter(s => s.toLowerCase().includes(input.toLowerCase()) && !tags.includes(s))
        .slice(0, maxSuggestions)
    : [];

  const addTag = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || tags.includes(trimmed)) { setInput(''); return; }
    onChange([...tags, trimmed]);
    setInput('');
  };

  const removeTag = (tag: string) => onChange(tags.filter(t => t !== tag));

  return (
    <View style={[styles.wrap, style]}>
      <Text style={styles.label}>{label}</Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}

      {/* Existing tags */}
      {tags.length > 0 && (
        <View style={styles.tagRow}>
          {tags.map(tag => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
              <TouchableOpacity
                onPress={() => removeTag(tag)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons name="close" size={12} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Input row */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          returnKeyType="done"
          onSubmitEditing={() => addTag(input)}
          blurOnSubmit={false}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            // Delay so taps on suggestions register first
            setTimeout(() => setFocused(false), 150);
          }}
        />
        <TouchableOpacity
          style={[styles.addBtn, !input.trim() && styles.addBtnDisabled]}
          onPress={() => addTag(input)}
          disabled={!input.trim()}
        >
          <Ionicons name="add" size={18} color={input.trim() ? '#fff' : COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Inline suggestions */}
      {filtered.length > 0 && (
        <View style={styles.suggestions}>
          {filtered.map((item, idx) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.suggestion,
                idx < filtered.length - 1 && styles.suggestionBorder,
              ]}
              onPress={() => addTag(item)}
              activeOpacity={0.7}
            >
              <Text style={styles.suggestionText}>{item}</Text>
              <Ionicons name="add-circle-outline" size={16} color={COLORS.primary} />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: SPACING.sm },
  label: {
    fontSize: 13, fontWeight: '700', color: COLORS.textSecondary,
    textTransform: 'uppercase', letterSpacing: 0.6,
  },
  hint: { fontSize: 12, color: COLORS.textMuted, marginTop: -4 },

  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: COLORS.primary + '20',
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5,
  },
  tagText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },

  inputRow: { flexDirection: 'row', gap: SPACING.sm },
  input: {
    flex: 1,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 10, paddingHorizontal: SPACING.md, paddingVertical: 10,
    color: COLORS.text, fontSize: 15,
  },
  addBtn: {
    backgroundColor: COLORS.primary, borderRadius: 10,
    width: 42, alignItems: 'center', justifyContent: 'center',
  },
  addBtnDisabled: {
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
  },

  suggestions: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  suggestion: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: 11,
  },
  suggestionBorder: {
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  suggestionText: { fontSize: 14, color: COLORS.text, flex: 1 },
});
