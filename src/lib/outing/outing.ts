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
  hours: OutingHour[];
}

const NO_FORECAST: HourVerdict = {
  time: "",
  verdict: "no-data",
  reason: "Nie udało się pobrać prognozy. Spróbuj za chwilę.",
};

export function assessOuting({ sailor, boat, water, forecast }: OutingInput): OutingAssessment {
  const hours = forecast.map((hour) => ({ forecast: hour, verdict: verdictForHour(hour, sailor, boat, water) }));
  return { current: hours.at(0)?.verdict ?? NO_FORECAST, hours };
}
