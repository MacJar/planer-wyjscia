import type { ForecastHour } from "@/lib/verdict/types";

export const OPEN_METEO_ATTRIBUTION = "Dane: Open-Meteo.com (CC BY 4.0)";
export const DEFAULT_OPEN_METEO_BASE_URL = "https://api.open-meteo.com/v1/forecast";

interface OpenMeteoResponse {
  hourly?: {
    time?: string[];
    wind_speed_10m?: (number | null)[];
    wind_gusts_10m?: (number | null)[];
    wind_direction_10m?: (number | null)[];
  };
}

export function buildForecastUrl(lat: number, lon: number, hours = 12, baseUrl = DEFAULT_OPEN_METEO_BASE_URL): string {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    hourly: "wind_speed_10m,wind_gusts_10m,wind_direction_10m",
    wind_speed_unit: "kn",
    timezone: "auto",
    forecast_hours: String(hours),
  });
  return `${baseUrl}?${params.toString()}`;
}

/** Maps an Open-Meteo response to forecast hours; missing values become null (never guessed). */
export function parseForecast(json: OpenMeteoResponse, hours = 12): ForecastHour[] {
  const h = json.hourly;
  if (!h?.time) return [];
  return h.time.slice(0, hours).map((time, i) => ({
    time,
    windKnots: h.wind_speed_10m?.[i] ?? null,
    gustKnots: h.wind_gusts_10m?.[i] ?? null,
    directionDeg: h.wind_direction_10m?.[i] ?? null,
  }));
}

/** Fetches the next `hours` hours. On failure returns an empty list (UI shows "brak danych"). */
export async function fetchForecast(
  lat: number,
  lon: number,
  hours = 12,
  fetchImpl: typeof fetch = fetch,
  baseUrl = DEFAULT_OPEN_METEO_BASE_URL,
): Promise<ForecastHour[]> {
  try {
    const res = await fetchImpl(buildForecastUrl(lat, lon, hours, baseUrl));
    if (!res.ok) return [];
    return parseForecast((await res.json()) as OpenMeteoResponse, hours);
  } catch {
    return [];
  }
}
