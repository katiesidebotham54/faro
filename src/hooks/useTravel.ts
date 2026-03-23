import { useState, useEffect, useCallback } from 'react';
import { FlightOption, HotelOption, TripInput } from '@/types';
import {
  searchFlights, searchHotels,
  getMockFlights, getMockHotels,
} from '@/services/travelService';

interface TravelState {
  flights: FlightOption[];
  hotels: HotelOption[];
  isLoading: boolean;
  error: string | null;
  usingMock: boolean;
}

export const useTravel = (input: TripInput | null) => {
  const [state, setState] = useState<TravelState>({
    flights: [], hotels: [], isLoading: false, error: null, usingMock: false,
  });

  const fetch = useCallback(async () => {
    if (!input) return;
    setState(s => ({ ...s, isLoading: true, error: null }));

    const hasCredentials =
      !!process.env.EXPO_PUBLIC_AMADEUS_CLIENT_ID &&
      !!process.env.EXPO_PUBLIC_AMADEUS_CLIENT_SECRET;

    try {
      if (!hasCredentials) {
        // Graceful fallback: show mock data with a notice
        setState({
          flights: getMockFlights(input),
          hotels: getMockHotels(input),
          isLoading: false,
          error: null,
          usingMock: true,
        });
        return;
      }

      const [flights, hotels] = await Promise.all([
        searchFlights(input),
        searchHotels(input),
      ]);
      setState({ flights, hotels, isLoading: false, error: null, usingMock: false });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load travel options';
      // Fall back to mock on error rather than showing blank
      setState({
        flights: getMockFlights(input),
        hotels: getMockHotels(input),
        isLoading: false,
        error: msg,
        usingMock: true,
      });
    }
  }, [input?.destination, input?.startDate, input?.endDate, input?.travelers]);

  useEffect(() => { fetch(); }, [fetch]);

  return { ...state, refresh: fetch };
};
