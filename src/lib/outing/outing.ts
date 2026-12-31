import type { Boat, ForecastHour, HourVerdict, SailorThresholds, WaterBody } from "@/lib/verdict/types";
import { verdictForHour } from "@/lib/verdict/verdict";

export interface OutingInput {
  sailor: SailorThresholds;
  boat: Boat;
  water: WaterBody;
  /** May be empty when the forecast is down. */
  forecast: ForecastHour[];
}

export interface OutingHour {
  forecast: ForecastHour;
  verdict: HourVerdict;
}

/** Ocena wyjścia: the verdicts for one boat on one water body. */
export interface OutingAssessment {
  /** Always present: without a forecast it is "no-data", never a guess. */
  current: HourVerdict;
  /** Exactly OUTING_HOURS long, or empty when there is no forecast at all. */
  hours: OutingHour[];
}

export const OUTING_HOURS = 12;

const NO_FORECAST: HourVerdict = {
  time: "",
  verdict: "no-data",
  reason: "Nie udało się pobrać prognozy. Spróbuj za chwilę.",
};

export function assessOuting({ sailor, boat, water, forecast }: OutingInput): OutingAssessment {
  const hours = fillMissingHours(forecast).map((hour) => ({
    forecast: hour,
    verdict: verdictForHour(hour, sailor, boat, water),
  }));
  return { current: hours.at(0)?.verdict ?? NO_FORECAST, hours };
}

/** Hours the forecast did not reach still belong to the outing (PRD US-04): they are shown as "no-data". */
function fillMissingHours(forecast: ForecastHour[]): ForecastHour[] {
  const last = forecast.at(-1);
  if (!last) return [];
  const missing = Array.from({ length: Math.max(0, OUTING_HOURS - forecast.length) }, (_, i) => ({
    time: addHours(last.time, i + 1),
    windKnots: null,
    gustKnots: null,
    directionDeg: null,
  }));
  return [...forecast.slice(0, OUTING_HOURS), ...missing];
}

/** Adds hours to a local "YYYY-MM-DDTHH:mm" without applying any time zone. */
function addHours(time: string, count: number): string {
  return new Date(Date.parse(`${time}Z`) + count * 3_600_000).toISOString().slice(0, 16);
}
