export const COLORS = {
  // Brand palette
  primary: '#2E5C8A',      // Trust & Reliability
  primaryDark: '#1F4068',  // Pressed / deep states
  secondary: '#FF6B6B',    // Excitement & Energy
  accent: '#4ECDC4',       // Innovation & Technology
  // Dark theme surfaces (preserved)
  background: '#0F0F1A',
  surface: '#1A1A2E',
  surfaceLight: '#252540',
  // Text
  text: '#FFFFFF',
  textSecondary: '#A0A0C0',
  textMuted: '#606080',
  border: '#2A2A4A',
  // Semantic
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
} as const;

export const FONTS = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semiBold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  extraBold: 'Poppins_800ExtraBold',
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

export { AIRLINES, searchAirlines } from './airlines';
export { HOTEL_BRANDS, searchHotelBrands } from './hotels';
export { AIRPORTS, searchAirports } from './airports';
export type { Airport } from './airports';

export const BUDGET_LEVELS = [
  { label: 'Budget', value: 'budget', description: 'Hostels, street food, free activities' },
  { label: 'Moderate', value: 'moderate', description: 'Mid-range hotels, local restaurants' },
  { label: 'Luxury', value: 'luxury', description: 'Premium hotels, fine dining, VIP experiences' },
] as const;
