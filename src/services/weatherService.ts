export interface WeatherDay {
  date: string;
  maxTemp: number;
  minTemp: number;
  precipProbability: number;
  weatherCode: number;
  description: string;
}

const WMO_DESCRIPTIONS: Record<number, string> = {
  0: 'Clear',
  1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Icy fog',
  51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow',
  80: 'Rain showers', 81: 'Showers', 82: 'Heavy showers',
  95: 'Thunderstorm', 96: 'Thunderstorm + hail', 99: 'Heavy thunderstorm',
};

export const getWeatherIconName = (code: number): string => {
  if (code === 0) return 'sunny-outline';
  if (code <= 2) return 'partly-sunny-outline';
  if (code <= 3) return 'cloudy-outline';
  if (code <= 48) return 'cloud-outline';
  if (code <= 55) return 'rainy-outline';
  if (code <= 65) return 'rainy-outline';
  if (code <= 75) return 'snow-outline';
  if (code <= 82) return 'rainy-outline';
  return 'thunderstorm-outline';
};

export const fetchWeather = async (
  destination: string,
  startDate: string,
  endDate: string,
): Promise<WeatherDay[]> => {
  // Geocode the destination
  const cityName = destination.split(',')[0].trim();
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&format=json`,
  );
  if (!geoRes.ok) throw new Error('Geocoding failed');
  const geoData = await geoRes.json();
  const loc = geoData.results?.[0];
  if (!loc) throw new Error(`Location not found: ${cityName}`);

  // Fetch daily forecast
  const params = new URLSearchParams({
    latitude: String(loc.latitude),
    longitude: String(loc.longitude),
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weathercode',
    start_date: startDate,
    end_date: endDate,
    timezone: 'auto',
    temperature_unit: 'fahrenheit',
  });

  const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!weatherRes.ok) throw new Error('Weather fetch failed');
  const weatherData = await weatherRes.json();

  const daily = weatherData.daily;
  if (!daily?.time) return [];

  return (daily.time as string[]).map((date: string, i: number) => ({
    date,
    maxTemp: Math.round(daily.temperature_2m_max[i] ?? 0),
    minTemp: Math.round(daily.temperature_2m_min[i] ?? 0),
    precipProbability: daily.precipitation_probability_max[i] ?? 0,
    weatherCode: daily.weathercode[i] ?? 0,
    description: WMO_DESCRIPTIONS[daily.weathercode[i]] ?? 'Unknown',
  }));
};
