export interface User {
  id: string;
  email: string;
  name: string;
  authProvider: 'google' | 'apple';
  createdAt: string;
}

export interface UserProfile {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  homeAirport: string | null;
  preferredAirlines: string[];
  preferredHotels: string[];
  travelStyle: string[];
  dietaryRestrictions: string[];
  placesTraveled: string[];
  placesWishlist: string[];
  updatedAt: string | null;
}

export interface TripLeg {
  destination: string;
  startDate: string;
  endDate: string;
  days: number;
}

export interface TripInput {
  destination: string;
  startDate: string;
  endDate: string;
  days: number;
  budget: number;
  budgetLevel: 'budget' | 'moderate' | 'luxury';
  travelers: number;
  travelStyle: string[];
  interests: string[];
  /** Defined when trip has multiple stops (road trip). Top-level destination/dates are the overall summary. */
  legs?: TripLeg[];
}

export interface ActivityLocation {
  name: string;
  lat: number;
  lng: number;
}

export type ActivityCategory = 'sightseeing' | 'food' | 'transport' | 'accommodation' | 'activity';

export type TransportMode = 'walk' | 'transit' | 'bus' | 'drive';

export interface Activity {
  id: string;
  time: string;
  name: string;
  description: string;
  location: ActivityLocation;
  duration: number;
  travelMinutes: number;
  transportMode?: TransportMode;
  category: ActivityCategory;
  cost: number;
}

export interface ItineraryDay {
  day: number;
  date: string;
  activities: Activity[];
}

export interface Itinerary {
  itinerary: ItineraryDay[];
}

export type TripStatus = 'planning' | 'confirmed' | 'done';

export interface Trip {
  id: string;
  userId: string;
  input: TripInput;
  itinerary: Itinerary;
  status?: TripStatus;
  shareId?: string;
  savedFlight?: FlightOption;
  savedHotel?: HotelOption;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface FlightOption {
  id: string;
  airline: string;
  departure: string;
  arrival: string;
  price: number;
  currency: string;
  bookingUrl: string;
}

export interface HotelOption {
  id: string;
  name: string;
  stars: number;
  pricePerNight: number;
  currency: string;
  location: ActivityLocation;
  bookingUrl: string;
}
