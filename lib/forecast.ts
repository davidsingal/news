const LATITUDE = 41.09;
const LONGITUDE = 1.25;
const TIMEOUT_MS = 6_000;
const REVALIDATE_SECONDS = 3600;

const COMMON = `latitude=${LATITUDE}&longitude=${LONGITUDE}&timezone=Europe%2FMadrid&forecast_days=7`;
const WEATHER_URL = `https://api.open-meteo.com/v1/forecast?${COMMON}&wind_speed_unit=kn&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant`;
const MARINE_URL = `https://marine-api.open-meteo.com/v1/marine?${COMMON}&daily=wave_height_max,wave_period_max&current=sea_surface_temperature`;

type Series = (number | null)[];

export interface WeatherResponse {
  daily: {
    time: string[];
    weather_code: Series;
    temperature_2m_max: Series;
    temperature_2m_min: Series;
    precipitation_probability_max: Series;
    wind_speed_10m_max: Series;
    wind_gusts_10m_max: Series;
    wind_direction_10m_dominant: Series;
  };
}

export interface MarineResponse {
  current?: { sea_surface_temperature?: number | null };
  daily: { time: string[]; wave_height_max: Series; wave_period_max: Series };
}

export interface ForecastDay {
  /** Local date, YYYY-MM-DD. */
  date: string;
  isWeekend: boolean;
  sky: string;
  maxTemperature?: number;
  minTemperature?: number;
  rainProbability?: number;
  windKnots?: number;
  gustKnots?: number;
  windFrom?: string;
  waveMetres?: number;
  wavePeriod?: number;
  seaState?: string;
}

export interface Forecast {
  days: ForecastDay[];
  seaTemperature?: number;
}

/** WMO weather interpretation codes. */
export function describeSky(code: number | undefined): string {
  if (code === undefined) return "Sin datos";
  if (code === 0) return "Despejado";
  if (code <= 2) return "Algunas nubes";
  if (code === 3) return "Nublado";
  if (code <= 48) return "Niebla";
  if (code <= 57) return "Llovizna";
  if (code <= 67) return "Lluvia";
  if (code <= 77) return "Nieve";
  if (code <= 82) return "Chubascos";
  if (code <= 86) return "Chubascos de nieve";
  return "Tormenta";
}

/** Douglas scale, by significant wave height in metres. */
export function describeSea(metres: number): string {
  const scale: [limit: number, name: string][] = [
    [0.1, "Rizada"],
    [0.5, "Marejadilla"],
    [1.25, "Marejada"],
    [2.5, "Fuerte marejada"],
    [4, "Gruesa"],
    [6, "Muy gruesa"],
    [9, "Arbolada"],
  ];
  return scale.find(([limit]) => metres < limit)?.[1] ?? "Montañosa";
}

export function compass(degrees: number): string {
  return ["N", "NE", "E", "SE", "S", "SO", "O", "NO"][Math.round(degrees / 45) % 8]!;
}

const isWeekend = (date: string) => [0, 5, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());

export function buildForecast(weather: WeatherResponse, marine?: MarineResponse): Forecast {
  const days = weather.daily.time.map((date, index): ForecastDay => {
    const read = (series: Series | undefined, at = index) => series?.[at] ?? undefined;
    const { daily } = weather;
    const marineIndex = marine?.daily.time.indexOf(date) ?? -1;
    const waveMetres = read(marine?.daily.wave_height_max, marineIndex);
    const direction = read(daily.wind_direction_10m_dominant);
    return {
      date,
      isWeekend: isWeekend(date),
      sky: describeSky(read(daily.weather_code)),
      maxTemperature: read(daily.temperature_2m_max),
      minTemperature: read(daily.temperature_2m_min),
      rainProbability: read(daily.precipitation_probability_max),
      windKnots: read(daily.wind_speed_10m_max),
      gustKnots: read(daily.wind_gusts_10m_max),
      windFrom: direction === undefined ? undefined : compass(direction),
      waveMetres,
      wavePeriod: read(marine?.daily.wave_period_max, marineIndex),
      seaState: waveMetres === undefined ? undefined : describeSea(waveMetres),
    };
  });
  return { days, seaTemperature: marine?.current?.sea_surface_temperature ?? undefined };
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: REVALIDATE_SECONDS },
  } as RequestInit);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}

/** The page works without it: no weather means no panel, no marine data means no waves. */
export async function getForecast(): Promise<Forecast | undefined> {
  const [weather, marine] = await Promise.allSettled([
    getJson<WeatherResponse>(WEATHER_URL),
    getJson<MarineResponse>(MARINE_URL),
  ]);
  if (marine.status === "rejected") console.error(`[forecast] marine: ${String(marine.reason)}`);
  if (weather.status === "rejected") {
    console.error(`[forecast] weather: ${String(weather.reason)}`);
    return undefined;
  }
  try {
    return buildForecast(weather.value, marine.status === "fulfilled" ? marine.value : undefined);
  } catch (error) {
    console.error(`[forecast] unexpected response: ${String(error)}`);
    return undefined;
  }
}
