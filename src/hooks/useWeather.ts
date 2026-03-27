import { useState, useEffect } from 'react';
import { fetchWeather, WeatherDay } from '@/services/weatherService';

export const useWeather = (
  destination: string | null,
  startDate: string | null,
  endDate: string | null,
) => {
  const [weather, setWeather] = useState<WeatherDay[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!destination || !startDate || !endDate) return;

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetchWeather(destination, startDate, endDate)
      .then(data => { if (!cancelled) setWeather(data); })
      .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Weather unavailable'); })
      .finally(() => { if (!cancelled) setIsLoading(false); });

    return () => { cancelled = true; };
  }, [destination, startDate, endDate]);

  return { weather, isLoading, error };
};
