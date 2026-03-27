import { useMemo } from 'react';
import { TripInput } from '@/types';
import { BookingPlatform, getFlightLinks, getHotelLinks } from '@/services/travelService';

export const useTravel = (input: TripInput | null, origin = 'NYC') => {
  const flightLinks = useMemo<BookingPlatform[]>(
    () => (input ? getFlightLinks(input, origin) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [input?.destination, input?.startDate, input?.endDate, input?.travelers, origin],
  );

  const hotelLinks = useMemo<BookingPlatform[]>(
    () => (input ? getHotelLinks(input) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [input?.destination, input?.startDate, input?.endDate, input?.travelers],
  );

  return { flightLinks, hotelLinks };
};
