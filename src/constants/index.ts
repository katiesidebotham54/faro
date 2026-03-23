export const COLORS = {
  primary: '#4F6EF7',
  primaryDark: '#3A55D4',
  background: '#0F0F1A',
  surface: '#1A1A2E',
  surfaceLight: '#252540',
  text: '#FFFFFF',
  textSecondary: '#A0A0C0',
  textMuted: '#606080',
  border: '#2A2A4A',
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  accent: '#FF6B6B',
} as const;

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const TRAVEL_STYLES = [
  'Adventure',
  'Cultural',
  'Relaxation',
  'Food & Drink',
  'Nature',
  'City Break',
  'Family',
  'Romantic',
] as const;

export const INTERESTS = [
  'Museums',
  'Hiking',
  'Beaches',
  'Nightlife',
  'History',
  'Architecture',
  'Street Food',
  'Shopping',
  'Photography',
  'Sports',
  'Wellness',
  'Local Culture',
] as const;

export const BUDGET_LEVELS = [
  { label: 'Budget', value: 'budget', description: 'Hostels, street food, free activities' },
  { label: 'Moderate', value: 'moderate', description: 'Mid-range hotels, local restaurants' },
  { label: 'Luxury', value: 'luxury', description: 'Premium hotels, fine dining, VIP experiences' },
] as const;
