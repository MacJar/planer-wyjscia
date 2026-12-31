export type ExperienceLevel = "beginner" | "intermediate" | "advanced";

export interface SailorThresholds {
  /** Max comfortable mean wind, Beaufort. */
  maxWindBft: number;
  /** Max comfortable gusts, Beaufort. */
  maxGustBft: number;
}

export interface Boat {
  canReef: boolean;
  /** Upper wind limit for the boat, Beaufort. */
  maxWindBft: number;
}

export interface WaterBody {
  kind: "lake" | "sea";
  /** Wind directions (degrees, meteorological "from") that blow from land, as [from, to] clockwise sector. */
  offshoreSector: [number, number] | null;
  /** Wind from land above this Beaufort gives "stay". */
  offshoreMaxBft: number;
}

export interface ForecastHour {
  time: string;
  windKnots: number | null;
  gustKnots: number | null;
  directionDeg: number | null;
}

export type Verdict = "go" | "reef" | "stay" | "no-data";

export interface HourVerdict {
  time: string;
  verdict: Verdict;
  reason: string;
}

export const DEFAULT_THRESHOLDS: Record<ExperienceLevel, SailorThresholds> = {
  beginner: { maxWindBft: 3, maxGustBft: 4 },
  intermediate: { maxWindBft: 4, maxGustBft: 5 },
  advanced: { maxWindBft: 5, maxGustBft: 6 },
};

export const DEFAULT_OFFSHORE_MAX_BFT = 4;
