import { OPEN_METEO_BASE_URL } from "astro:env/server";
import { OUTING_HOURS } from "@/lib/outing/outing";
import { DEFAULT_OPEN_METEO_BASE_URL, fetchForecast } from "@/lib/forecast/openMeteo";

/** The forecast source of the running app; e2e points `OPEN_METEO_BASE_URL` at a stub. */
export const forecastFor = (latitude: number, longitude: number) =>
  fetchForecast(latitude, longitude, OUTING_HOURS, fetch, OPEN_METEO_BASE_URL ?? DEFAULT_OPEN_METEO_BASE_URL);
