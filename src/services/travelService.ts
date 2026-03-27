import { TripInput } from '@/types';

// ─── IATA resolution ──────────────────────────────────────────────────────────

const CITY_TO_IATA: Record<string, string> = {
  'tokyo': 'TYO', 'osaka': 'OSA', 'kyoto': 'ITM',
  'paris': 'CDG', 'london': 'LHR', 'amsterdam': 'AMS',
  'new york': 'JFK', 'los angeles': 'LAX', 'chicago': 'ORD',
  'dubai': 'DXB', 'singapore': 'SIN', 'bangkok': 'BKK',
  'barcelona': 'BCN', 'rome': 'FCO', 'berlin': 'BER',
  'sydney': 'SYD', 'melbourne': 'MEL', 'toronto': 'YYZ',
  'hong kong': 'HKG', 'seoul': 'ICN', 'istanbul': 'IST',
  'mexico city': 'MEX', 'buenos aires': 'EZE', 'cairo': 'CAI',
  'cape town': 'CPT', 'nairobi': 'NBO', 'mumbai': 'BOM',
  'miami': 'MIA', 'san francisco': 'SFO', 'seattle': 'SEA',
  'denver': 'DEN', 'dallas': 'DFW', 'houston': 'IAH',
  'boston': 'BOS', 'atlanta': 'ATL', 'las vegas': 'LAS',
  'orlando': 'MCO', 'honolulu': 'HNL', 'cancun': 'CUN',
  'lisbon': 'LIS', 'madrid': 'MAD', 'vienna': 'VIE',
  'prague': 'PRG', 'budapest': 'BUD', 'stockholm': 'ARN',
  'copenhagen': 'CPH', 'athens': 'ATH', 'milan': 'MXP',
  'zurich': 'ZRH', 'brussels': 'BRU', 'helsinki': 'HEL',
  'oslo': 'OSL', 'dublin': 'DUB', 'edinburgh': 'EDI',
  'bali': 'DPS', 'phuket': 'HKT', 'kuala lumpur': 'KUL',
  'jakarta': 'CGK', 'manila': 'MNL', 'taipei': 'TPE',
  'beijing': 'PEK', 'shanghai': 'PVG', 'auckland': 'AKL',
  'queenstown': 'ZQN', 'brisbane': 'BNE', 'doha': 'DOH',
  'abu dhabi': 'AUH', 'casablanca': 'CMN', 'johannesburg': 'JNB',
  'lima': 'LIM', 'bogota': 'BOG', 'sao paulo': 'GRU',
  'rio de janeiro': 'GIG', 'vancouver': 'YVR', 'montreal': 'YUL',
  'new delhi': 'DEL', 'bangalore': 'BLR',
};

export const resolveIATA = (destination: string): string => {
  const key = destination.toLowerCase().split(',')[0].trim();
  if (CITY_TO_IATA[key]) return CITY_TO_IATA[key];
  for (const [city, code] of Object.entries(CITY_TO_IATA)) {
    if (key.includes(city) || city.includes(key)) return code;
  }
  return destination.substring(0, 3).toUpperCase();
};

const toSkyDate = (date: string) => date.replace(/-/g, '').slice(2); // "2026-04-01" → "260401"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BookingPlatform {
  id: string;
  name: string;
  tagline: string;
  color: string;
  url: string;
}

// ─── Flight deep links ────────────────────────────────────────────────────────

export const getFlightLinks = (input: TripInput, origin: string): BookingPlatform[] => {
  const org = (origin || 'NYC').toUpperCase();
  const dest = resolveIATA(input.destination);
  const dep = input.startDate;
  const ret = input.endDate ?? input.startDate;
  const pax = input.travelers ?? 1;

  return [
    {
      id: 'google',
      name: 'Google Flights',
      tagline: 'Best for comparing all airlines',
      color: '#4285F4',
      url: `https://www.google.com/flights#flt=${org}.${dest}.${dep}*${dest}.${org}.${ret};c:USD;e:1;px:${pax};sc:b`,
    },
    {
      id: 'skyscanner',
      name: 'Skyscanner',
      tagline: 'See the cheapest days to fly',
      color: '#00B2E0',
      url: `https://www.skyscanner.com/transport/flights/${org.toLowerCase()}/${dest.toLowerCase()}/${toSkyDate(dep)}/${toSkyDate(ret)}/?adults=${pax}&currency=USD`,
    },
    {
      id: 'kayak',
      name: 'Kayak',
      tagline: 'Compare hundreds of travel sites',
      color: '#FF690F',
      url: `https://www.kayak.com/flights/${org}-${dest}/${dep}/${ret}/${pax}adults`,
    },
    {
      id: 'expedia',
      name: 'Expedia',
      tagline: 'Bundle flights + hotel for savings',
      color: '#00355F',
      url: `https://www.expedia.com/Flights-Search?trip=roundtrip&leg1=from:${org},to:${dest},departure:${dep}TANYT&leg2=from:${dest},to:${org},departure:${ret}TANYT&passengers=adults:${pax},children:0&options=cabinclass:economy&mode=search`,
    },
  ];
};

// ─── Hotel deep links ─────────────────────────────────────────────────────────

export const getHotelLinks = (input: TripInput): BookingPlatform[] => {
  const dest = encodeURIComponent(input.destination.split(',')[0]);
  const checkin = input.startDate;
  const checkout = input.endDate ?? input.startDate;
  const guests = input.travelers ?? 1;

  return [
    {
      id: 'booking',
      name: 'Booking.com',
      tagline: 'Largest selection, free cancellation options',
      color: '#003580',
      url: `https://www.booking.com/searchresults.html?ss=${dest}&checkin=${checkin}&checkout=${checkout}&group_adults=${guests}&no_rooms=1`,
    },
    {
      id: 'airbnb',
      name: 'Airbnb',
      tagline: 'Homes, apartments & unique stays',
      color: '#FF5A5F',
      url: `https://www.airbnb.com/s/${dest}/homes?checkin=${checkin}&checkout=${checkout}&adults=${guests}`,
    },
    {
      id: 'hotels',
      name: 'Hotels.com',
      tagline: 'Earn free nights with every 10 booked',
      color: '#C8102E',
      url: `https://www.hotels.com/search.do?q-destination=${dest}&q-check-in=${checkin}&q-check-out=${checkout}&q-rooms=1&q-room-0-adults=${guests}`,
    },
    {
      id: 'expedia',
      name: 'Expedia',
      tagline: 'Bundle with flights for savings',
      color: '#00355F',
      url: `https://www.expedia.com/Hotel-Search?destination=${dest}&startDate=${checkin}&endDate=${checkout}&adults=${guests}`,
    },
  ];
};
