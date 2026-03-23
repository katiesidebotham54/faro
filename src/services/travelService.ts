import { FlightOption, HotelOption, TripInput } from '@/types';

const AMADEUS_BASE = 'https://test.api.amadeus.com';

// ─── Auth ─────────────────────────────────────────────────────────────────────
let _token: string | null = null;
let _tokenExpiry = 0;

const getToken = async (): Promise<string> => {
  if (_token && Date.now() < _tokenExpiry) return _token;

  const clientId = process.env.EXPO_PUBLIC_AMADEUS_CLIENT_ID ?? '';
  const clientSecret = process.env.EXPO_PUBLIC_AMADEUS_CLIENT_SECRET ?? '';

  if (!clientId || !clientSecret) {
    throw new Error('Amadeus API credentials not configured. Add EXPO_PUBLIC_AMADEUS_CLIENT_ID and EXPO_PUBLIC_AMADEUS_CLIENT_SECRET to .env');
  }

  const res = await fetch(`${AMADEUS_BASE}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=client_credentials&client_id=${clientId}&client_secret=${clientSecret}`,
  });

  if (!res.ok) throw new Error(`Amadeus auth failed: ${res.status}`);
  const data = await res.json();
  _token = data.access_token;
  _tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
  return _token!;
};

const amadeusGet = async (path: string): Promise<unknown> => {
  const token = await getToken();
  const res = await fetch(`${AMADEUS_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Amadeus API error ${res.status}: ${body}`);
  }
  return res.json();
};

// ─── IATA code resolution (simple hardcoded map for common cities) ─────────────
const CITY_TO_IATA: Record<string, string> = {
  'tokyo': 'TYO', 'osaka': 'OSA', 'kyoto': 'UKY',
  'paris': 'PAR', 'london': 'LON', 'amsterdam': 'AMS',
  'new york': 'NYC', 'los angeles': 'LAX', 'chicago': 'ORD',
  'dubai': 'DXB', 'singapore': 'SIN', 'bangkok': 'BKK',
  'barcelona': 'BCN', 'rome': 'ROM', 'berlin': 'BER',
  'sydney': 'SYD', 'melbourne': 'MEL', 'toronto': 'YTO',
  'hong kong': 'HKG', 'seoul': 'SEL', 'istanbul': 'IST',
  'mexico city': 'MEX', 'buenos aires': 'BUE', 'cairo': 'CAI',
  'cape town': 'CPT', 'nairobi': 'NBO', 'mumbai': 'BOM',
};

const resolveIATA = (destination: string): string => {
  const key = destination.toLowerCase().split(',')[0].trim();
  return CITY_TO_IATA[key] ?? destination.substring(0, 3).toUpperCase();
};

// ─── Flights ──────────────────────────────────────────────────────────────────
export const searchFlights = async (input: TripInput): Promise<FlightOption[]> => {
  const dest = resolveIATA(input.destination);

  // Use a generic origin for demo; in production derive from user's location/profile
  const origin = 'NYC';

  const params = new URLSearchParams({
    originLocationCode: origin,
    destinationLocationCode: dest,
    departureDate: input.startDate,
    returnDate: input.endDate,
    adults: String(input.travelers),
    max: '5',
    currencyCode: 'USD',
  });

  const data = await amadeusGet(`/v2/shopping/flight-offers?${params}`) as AmadeusFlightResponse;

  return (data.data ?? []).slice(0, 5).map((offer, i) => {
    const seg = offer.itineraries[0]?.segments[0];
    const price = parseFloat(offer.price.grandTotal ?? offer.price.total ?? '0');
    return {
      id: offer.id ?? String(i),
      airline: seg?.carrierCode ?? 'Unknown',
      departure: seg?.departure?.at ?? input.startDate,
      arrival: seg?.arrival?.at ?? input.startDate,
      price,
      currency: offer.price.currency ?? 'USD',
      bookingUrl: `https://www.google.com/flights?q=${origin}+to+${dest}+${input.startDate}`,
    };
  });
};

// ─── Hotels ───────────────────────────────────────────────────────────────────
export const searchHotels = async (input: TripInput): Promise<HotelOption[]> => {
  const dest = resolveIATA(input.destination);

  // Step 1: Get hotel IDs by city
  const listData = await amadeusGet(
    `/v1/reference-data/locations/hotels/by-city?cityCode=${dest}&ratings=3,4,5&amenities=RESTAURANT,WIFI`,
  ) as AmadeusHotelListResponse;

  const hotelIds = (listData.data ?? [])
    .slice(0, 10)
    .map((h: { hotelId: string }) => h.hotelId)
    .join(',');

  if (!hotelIds) return getMockHotels(input);

  // Step 2: Get offers for those hotels
  const offerParams = new URLSearchParams({
    hotelIds,
    checkInDate: input.startDate,
    checkOutDate: input.endDate,
    adults: String(input.travelers),
    currency: 'USD',
    bestRateOnly: 'true',
  });

  const offerData = await amadeusGet(
    `/v3/shopping/hotel-offers?${offerParams}`,
  ) as AmadeusHotelOfferResponse;

  return (offerData.data ?? []).slice(0, 5).map((item, i) => {
    const hotel = item.hotel;
    const offer = item.offers?.[0];
    const price = parseFloat(offer?.price?.total ?? '0');
    const nights = Math.max(
      Math.ceil((new Date(input.endDate).getTime() - new Date(input.startDate).getTime()) / 86400000),
      1,
    );
    return {
      id: hotel.hotelId ?? String(i),
      name: hotel.name ?? 'Hotel',
      stars: hotel.rating ? parseInt(hotel.rating) : 3,
      pricePerNight: price / nights,
      currency: offer?.price?.currency ?? 'USD',
      location: {
        name: hotel.address?.cityName ?? input.destination,
        lat: hotel.latitude ?? 0,
        lng: hotel.longitude ?? 0,
      },
      bookingUrl: `https://www.google.com/search?q=${encodeURIComponent(hotel.name ?? 'hotel')}+${encodeURIComponent(input.destination)}`,
    };
  });
};

// ─── Mock fallback (when API not configured) ───────────────────────────────────
export const getMockFlights = (input: TripInput): FlightOption[] => [
  { id: 'f1', airline: 'AA', departure: `${input.startDate}T08:00:00`, arrival: `${input.startDate}T14:30:00`, price: 450, currency: 'USD', bookingUrl: '#' },
  { id: 'f2', airline: 'UA', departure: `${input.startDate}T11:00:00`, arrival: `${input.startDate}T17:45:00`, price: 389, currency: 'USD', bookingUrl: '#' },
  { id: 'f3', airline: 'DL', departure: `${input.startDate}T14:00:00`, arrival: `${input.startDate}T20:20:00`, price: 512, currency: 'USD', bookingUrl: '#' },
];

export const getMockHotels = (input: TripInput): HotelOption[] => [
  { id: 'h1', name: `The ${input.destination} Grand`, stars: 5, pricePerNight: 280, currency: 'USD', location: { name: input.destination, lat: 0, lng: 0 }, bookingUrl: '#' },
  { id: 'h2', name: `${input.destination} Boutique Inn`, stars: 4, pricePerNight: 145, currency: 'USD', location: { name: input.destination, lat: 0, lng: 0 }, bookingUrl: '#' },
  { id: 'h3', name: `Budget Stay ${input.destination}`, stars: 3, pricePerNight: 72, currency: 'USD', location: { name: input.destination, lat: 0, lng: 0 }, bookingUrl: '#' },
];

// ─── Types ────────────────────────────────────────────────────────────────────
interface AmadeusFlightResponse {
  data?: Array<{
    id: string;
    price: { grandTotal?: string; total?: string; currency?: string };
    itineraries: Array<{
      segments: Array<{
        carrierCode: string;
        departure: { at: string };
        arrival: { at: string };
      }>;
    }>;
  }>;
}

interface AmadeusHotelListResponse {
  data?: Array<{ hotelId: string }>;
}

interface AmadeusHotelOfferResponse {
  data?: Array<{
    hotel: {
      hotelId: string;
      name: string;
      rating?: string;
      latitude?: number;
      longitude?: number;
      address?: { cityName: string };
    };
    offers?: Array<{
      price: { total: string; currency: string };
    }>;
  }>;
}
