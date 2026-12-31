import { knotsToBeaufort } from "./beaufort";
import type { Boat, ForecastHour, HourVerdict, SailorThresholds, Verdict, WaterBody } from "./types";

const SEVERITY: Record<Exclude<Verdict, "no-data">, number> = { go: 0, reef: 1, stay: 2 };
/** Gusts more than 50% stronger than mean wind count as gusty. */
const GUST_FACTOR_LIMIT = 1.5;

interface Finding {
  verdict: Exclude<Verdict, "no-data">;
  reason: string;
}

export function isInSector(deg: number, [from, to]: [number, number]): boolean {
  const d = ((deg % 360) + 360) % 360;
  return from <= to ? d >= from && d <= to : d >= from || d <= to;
}

/**
 * Verdict for one forecast hour: the worst of all criteria.
 * Missing data never yields "go".
 */
export function verdictForHour(
  hour: ForecastHour,
  sailor: SailorThresholds,
  boat: Boat,
  water: WaterBody,
): HourVerdict {
  const { windKnots, gustKnots, directionDeg } = hour;
  if (
    windKnots == null ||
    gustKnots == null ||
    directionDeg == null ||
    Number.isNaN(windKnots + gustKnots + directionDeg)
  ) {
    return { time: hour.time, verdict: "no-data", reason: "Brak kompletnych danych prognozy" };
  }
  const windBft = knotsToBeaufort(windKnots);
  const gustBft = knotsToBeaufort(gustKnots);
  const findings: Finding[] = [];

  if (windBft > boat.maxWindBft) {
    findings.push({ verdict: "stay", reason: `Wiatr ${windBft}°B przekracza limit łodzi ${boat.maxWindBft}°B` });
  }
  if (windBft > sailor.maxWindBft) {
    findings.push({ verdict: "stay", reason: `Wiatr ${windBft}°B przekracza Twój próg ${sailor.maxWindBft}°B` });
  }
  if (water.offshoreSector && isInSector(directionDeg, water.offshoreSector) && windBft > water.offshoreMaxBft) {
    findings.push({ verdict: "stay", reason: `Wiatr od lądu ${windBft}°B powyżej progu ${water.offshoreMaxBft}°B` });
  }
  // Multiplication, not a ratio: in a dead calm (0 kn) any gust is still "more than 50% stronger".
  const gusty = gustKnots > windKnots * GUST_FACTOR_LIMIT;
  if (gustBft > sailor.maxGustBft || gusty) {
    const reason =
      gustBft > sailor.maxGustBft
        ? `Porywy ${gustBft}°B przekraczają Twój próg ${sailor.maxGustBft}°B`
        : `Porywy o ponad 50% silniejsze od średniego wiatru`;
    findings.push(
      boat.canReef
        ? { verdict: "reef", reason }
        : { verdict: "stay", reason: `${reason}, a łodzi nie da się zrefować` },
    );
  }

  if (findings.length === 0) {
    return { time: hour.time, verdict: "go", reason: `Wiatr ${windBft}°B, porywy ${gustBft}°B — w Twoich progach` };
  }
  const worst = findings.reduce((a, b) => (SEVERITY[b.verdict] > SEVERITY[a.verdict] ? b : a));
  return { time: hour.time, verdict: worst.verdict, reason: worst.reason };
}

export function verdictsForForecast(
  hours: ForecastHour[],
  sailor: SailorThresholds,
  boat: Boat,
  water: WaterBody,
): HourVerdict[] {
  return hours.map((h) => verdictForHour(h, sailor, boat, water));
}
