import { describe, expect, it } from "vitest";
import { DEFAULT_THRESHOLDS, type ForecastHour } from "@/lib/verdict/types";
import { assessOuting } from "./outing";

const hour = (i: number, windKnots: number | null = 8, gustKnots: number | null = 10): ForecastHour => ({
  time: `2027-01-05T${String(10 + i)}:00`,
  windKnots,
  gustKnots,
  directionDeg: 270,
});
const assess = (forecast: ForecastHour[]) =>
  assessOuting({
    sailor: DEFAULT_THRESHOLDS.beginner,
    boat: { canReef: true, maxWindBft: 5 },
    water: { kind: "lake", offshoreSector: null, offshoreMaxBft: 4 },
    forecast,
  });

describe("assessOuting", () => {
  it("gives every forecast hour its verdict and keeps the numbers next to it", () => {
    const forecast = Array.from({ length: 12 }, (_, i) => hour(i, i < 6 ? 8 : 20, i < 6 ? 10 : 24));
    const { hours } = assess(forecast);
    expect(hours.map((h) => h.verdict.verdict)).toEqual([
      ...Array<string>(6).fill("go"),
      ...Array<string>(6).fill("stay"),
    ]);
    expect(hours.map((h) => h.forecast)).toEqual(forecast);
  });

  it("takes the first hour as the current one", () => {
    const { current } = assess([hour(0, 20, 24), hour(1)]);
    expect(current).toMatchObject({ time: "2027-01-05T10:00", verdict: "stay" });
  });

  it("is 'no-data' with a readable reason when there is no forecast at all", () => {
    const { current, hours } = assess([]);
    expect(current.verdict).toBe("no-data");
    expect(current.reason).toContain("prognozy");
    expect(hours).toEqual([]);
  });

  it("keeps a gap inside the forecast as 'no-data'", () => {
    const { hours } = assess([hour(0), hour(1, 8, null), hour(2)]);
    expect(hours.slice(0, 3).map((h) => h.verdict.verdict)).toEqual(["go", "no-data", "go"]);
  });

  it("ignores hours beyond the twelfth", () => {
    expect(assess(Array.from({ length: 13 }, (_, i) => hour(i))).hours).toHaveLength(12);
  });

  it("shows hours the forecast did not reach as 'no-data', also past midnight", () => {
    const evening = ["20", "21", "22", "23"].map((h) => ({ ...hour(0), time: `2027-01-05T${h}:00` }));
    const { hours } = assess([...evening, { ...hour(0), time: "2027-01-06T00:00" }]);
    expect(hours).toHaveLength(12);
    expect(hours.filter((h) => h.verdict.verdict === "no-data")).toHaveLength(7);
    expect(hours[5].verdict.time).toBe("2027-01-06T01:00");
  });
});
