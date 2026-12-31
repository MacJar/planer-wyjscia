import { describe, expect, it } from "vitest";
import { knotsAbove, knotsToBeaufort } from "./beaufort";
import { isInSector, verdictForHour } from "./verdict";
import type { Boat, ForecastHour, WaterBody } from "./types";
import { DEFAULT_THRESHOLDS } from "./types";

const sailor = DEFAULT_THRESHOLDS.beginner; // 3°B wind, 4°B gusts
const reefable: Boat = { canReef: true, maxWindBft: 6 };
const noReef: Boat = { canReef: false, maxWindBft: 6 };
const lake: WaterBody = { kind: "lake", offshoreSector: null, offshoreMaxBft: 4 };
const sea: WaterBody = { kind: "sea", offshoreSector: [90, 180], offshoreMaxBft: 4 };
const h = (wind: number | null, gust: number | null, dir: number | null = 270): ForecastHour => ({
  time: "2027-01-05T10:00",
  windKnots: wind,
  gustKnots: gust,
  directionDeg: dir,
});

describe("knotsToBeaufort", () => {
  it.each([
    [0, 0],
    [3.9, 1],
    [6.9, 2],
    [10.9, 3],
    [11, 4],
    [16.9, 4],
    [17, 5],
    [70, 12],
  ])("%s kn → %s°B", (kn, bft) => {
    expect(knotsToBeaufort(kn)).toBe(bft);
  });
});

describe("knotsAbove", () => {
  it.each([0, 3, 4, 5, 11])("%s°B ends exactly where the next number begins", (bft) => {
    const knots = knotsAbove(bft) ?? NaN;
    expect(knotsToBeaufort(knots)).toBe(bft + 1);
    expect(knotsToBeaufort(knots - 0.01)).toBe(bft);
  });

  it("has no upper end at 12°B", () => {
    expect(knotsAbove(12)).toBeNull();
  });
});

describe("verdictForHour", () => {
  it("go when wind and gusts are within thresholds", () => {
    expect(verdictForHour(h(8, 11), sailor, reefable, lake).verdict).toBe("go");
  });

  it("reef when gusts exceed the sailor threshold but wind is fine (US-02)", () => {
    // wind 3°B (8 kn), gusts 5°B (18 kn)
    expect(verdictForHour(h(8, 18), sailor, reefable, lake).verdict).toBe("reef");
  });

  it("gusts just at the threshold stay go, just above give reef", () => {
    expect(verdictForHour(h(9, 13), sailor, reefable, lake).verdict).toBe("go"); // gusts 4°B
    expect(verdictForHour(h(10, 15), sailor, reefable, lake).verdict).toBe("go"); // exactly +50% is still go
    expect(verdictForHour(h(10, 16), sailor, reefable, lake).verdict).toBe("reef"); // gusts 4°B but >50%
    expect(verdictForHour(h(10, 17), sailor, reefable, lake).verdict).toBe("reef"); // gusts 5°B
  });

  it("reef when gusts are more than 50% stronger than mean wind", () => {
    expect(verdictForHour(h(5, 8), sailor, reefable, lake).verdict).toBe("reef");
  });

  it("gustiness applies at any mean wind, dead calm included (PRD decision 2026-12-31)", () => {
    expect(verdictForHour(h(0, 9), sailor, reefable, lake).verdict).toBe("reef");
    expect(verdictForHour(h(0, 9), sailor, noReef, lake).verdict).toBe("stay");
    expect(verdictForHour(h(4, 7), sailor, reefable, lake).verdict).toBe("reef");
    expect(verdictForHour(h(0, 0), sailor, reefable, lake).verdict).toBe("go");
  });

  it("the boat limit applies to mean wind only, not to gusts (PRD decision 2026-12-31)", () => {
    const smallBoat: Boat = { canReef: true, maxWindBft: 3 };
    expect(verdictForHour(h(10, 15), DEFAULT_THRESHOLDS.advanced, smallBoat, lake).verdict).toBe("go");
  });

  it("stay instead of reef when the boat cannot reef", () => {
    const v = verdictForHour(h(8, 18), sailor, noReef, lake);
    expect(v.verdict).toBe("stay");
    expect(v.reason).toContain("zrefować");
  });

  it("stay when wind exceeds the sailor threshold", () => {
    expect(verdictForHour(h(12, 14), sailor, reefable, lake).verdict).toBe("stay");
  });

  it("stay when wind exceeds the boat limit even for an advanced sailor", () => {
    const smallBoat: Boat = { canReef: true, maxWindBft: 3 };
    expect(verdictForHour(h(12, 14), DEFAULT_THRESHOLDS.advanced, smallBoat, lake).verdict).toBe("stay");
  });

  it("stay on offshore wind above the offshore threshold (US-03)", () => {
    const v = verdictForHour(h(18, 20, 135), DEFAULT_THRESHOLDS.advanced, reefable, sea);
    expect(v.verdict).toBe("stay");
    expect(v.reason).toContain("od lądu");
  });

  it("a sea without an offshore sector is not checked for offshore wind (PRD decision 2026-12-31)", () => {
    const openSea: WaterBody = { kind: "sea", offshoreSector: null, offshoreMaxBft: 4 };
    expect(verdictForHour(h(18, 20, 135), DEFAULT_THRESHOLDS.advanced, reefable, openSea).verdict).toBe("go");
  });

  it("offshore rule ignores wind from outside the sector", () => {
    expect(verdictForHour(h(18, 20, 300), DEFAULT_THRESHOLDS.advanced, reefable, sea).verdict).toBe("go");
  });

  it.each([
    [null, 10, 90],
    [8, null, 90],
    [8, 10, null],
  ])("never go with missing data (US-04): %s/%s/%s", (w, g, d) => {
    expect(verdictForHour(h(w, g, d), sailor, reefable, lake).verdict).toBe("no-data");
  });
});

describe("isInSector", () => {
  it("handles sectors crossing north", () => {
    expect(isInSector(350, [300, 30])).toBe(true);
    expect(isInSector(10, [300, 30])).toBe(true);
    expect(isInSector(180, [300, 30])).toBe(false);
  });
});
