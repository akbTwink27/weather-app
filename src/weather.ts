import type { Coordinates } from './coordinates.js';

export interface Weather {
  temperature: number;
  wind: number;
  humidity: number;
  timeZone: string;
  code: number;
  daylight: boolean;
}

export async function fetchWeather(point: Coordinates, signal: AbortSignal): Promise<Weather> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(point.latitude),
    longitude: String(point.longitude),
    current: 'temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m,is_day',
    wind_speed_unit: 'ms',
    timezone: 'auto',
  }).toString();

  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Open-Meteo: ' + response.status);
  const { current, timezone } = await response.json();
  const { temperature_2m, wind_speed_10m, relative_humidity_2m, weather_code, is_day } = current;
  const readings = [temperature_2m, wind_speed_10m, relative_humidity_2m, weather_code, is_day];
  if (!readings.every(Number.isFinite) || typeof timezone !== 'string') {
    throw new Error('Не хватает данных о погоде');
  }
  return {
    temperature: temperature_2m, wind: wind_speed_10m, humidity: relative_humidity_2m,
    code: weather_code, daylight: is_day === 1, timeZone: timezone,
  };
}

type Icon = 'sun' | 'moon' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm' | 'night' | 'partly';

export function condition(code: number, daylight: boolean): { text: string; icon: Icon } {
  // У Open-Meteo снег бывает и в группе ливней.
  if (code === 0) return { text: 'Ясно', icon: daylight ? 'sun' : 'moon' };
  if (code <= 2) return { text: 'Переменная облачность', icon: daylight ? 'partly' : 'night' };
  if (code === 3) return { text: 'Пасмурно', icon: 'cloud' };
  if (code === 45 || code === 48) return { text: 'Туман', icon: 'fog' };
  if (code >= 51 && code <= 57) return { text: 'Морось', icon: 'rain' };
  if (code >= 61 && code <= 67) return { text: 'Дождь', icon: 'rain' };
  if (code >= 80 && code <= 82) return { text: 'Ливень', icon: 'rain' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { text: 'Снег', icon: 'snow' };
  }
  if (code >= 95) return { text: 'Гроза', icon: 'storm' };
  return { text: 'Нет описания', icon: 'cloud' };
}
