import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '@/constants';
import { searchAirports, Airport } from '@/constants/airports';

interface Props {
  value: string | null; // IATA code stored
  onChange: (code: string | null) => void;
}

export function AirportInput({ value, onChange }: Props) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const results: Airport[] = focused && query.trim().length > 0
    ? searchAirports(query, 5)
    : [];

  const selectedAirport = value
    ? searchAirports(value, 1).find(a => a.code === value) ?? null
    : null;

  const handleSelect = (airport: Airport) => {
    onChange(airport.code);
    setQuery('');
    setFocused(false);
  };

  const handleClear = () => {
    onChange(null);
    setQuery('');
  };

  // Show selected state
  if (value && !focused) {
    return (
      <TouchableOpacity style={styles.selected} onPress={() => setFocused(true)} activeOpacity={0.8}>
        <View style={styles.selectedLeft}>
          <Text style={styles.selectedCode}>{value}</Text>
          <Text style={styles.selectedName}>
            {selectedAirport ? `${selectedAirport.city} · ${selectedAirport.name}` : value}
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleClear}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close-circle" size={20} color={COLORS.textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.inputRow}>
        <Ionicons name="airplane-outline" size={16} color={COLORS.textMuted} style={styles.icon} />
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder="Search city or airport code…"
          placeholderTextColor={COLORS.textMuted}
          autoCapitalize="none"
          returnKeyType="search"
          autoFocus={focused && !value}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
        />
        {(query.length > 0 || value) && (
          <TouchableOpacity onPress={() => { setQuery(''); if (value) handleClear(); }}>
            <Ionicons name="close" size={16} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {results.length > 0 && (
        <View style={styles.results}>
          {results.map((airport, idx) => (
            <TouchableOpacity
              key={airport.code}
              style={[
                styles.result,
                idx < results.length - 1 && styles.resultBorder,
              ]}
              onPress={() => handleSelect(airport)}
              activeOpacity={0.7}
            >
              <View style={styles.codeBox}>
                <Text style={styles.code}>{airport.code}</Text>
              </View>
              <View style={styles.resultInfo}>
                <Text style={styles.resultCity}>{airport.city}</Text>
                <Text style={styles.resultName} numberOfLines={1}>{airport.name}</Text>
              </View>
              <Text style={styles.resultCountry}>{airport.country}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {focused && query.trim().length > 0 && results.length === 0 && (
        <View style={styles.noResults}>
          <Text style={styles.noResultsText}>No airports found</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: SPACING.sm },

  selected: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.primary + '15',
    borderRadius: 12, borderWidth: 1, borderColor: COLORS.primary + '40',
    paddingHorizontal: SPACING.md, paddingVertical: 12,
  },
  selectedLeft: { gap: 2 },
  selectedCode: { fontSize: 22, fontWeight: '800', color: COLORS.primary, letterSpacing: 2 },
  selectedName: { fontSize: 12, color: COLORS.textSecondary },

  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, paddingHorizontal: SPACING.md, paddingVertical: 10,
  },
  icon: { },
  input: { flex: 1, color: COLORS.text, fontSize: 15 },

  results: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden',
  },
  result: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingHorizontal: SPACING.md, paddingVertical: 10,
  },
  resultBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  codeBox: {
    backgroundColor: COLORS.primary + '20', borderRadius: 6,
    paddingHorizontal: 7, paddingVertical: 3, minWidth: 44, alignItems: 'center',
  },
  code: { fontSize: 13, fontWeight: '800', color: COLORS.primary, letterSpacing: 1 },
  resultInfo: { flex: 1 },
  resultCity: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  resultName: { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },
  resultCountry: { fontSize: 11, color: COLORS.textMuted },

  noResults: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10, borderWidth: 1, borderColor: COLORS.border,
    padding: SPACING.md,
  },
  noResultsText: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center' },
});
