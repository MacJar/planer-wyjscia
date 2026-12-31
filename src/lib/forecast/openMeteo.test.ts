import { describe, expect, it, vi } from "vitest";
import type { Boat, SailorThresholds, WaterBody } from "@/lib/verdict/types";
import { verdictForHour } from "@/lib/verdict/verdict";
import { buildForecastUrl, fetchForecast, parseForecast } from "./openMeteo";

const sample = {
  hourly: {
    time: ["2027-01-05T10:00", "2027-01-05T11:00"],
    wind_speed_10m: [8.2, null],
    wind_gusts_10m: [14.1, 15],
    wind_direction_10m: [250, 260],
  },
};

describe("openMeteo client", () => {
  it("requests knots and the three wind fields", () => {
    const url = buildForecastUrl(54.4, 18.6);
    expect(url).toContain("wind_speed_unit=kn");
    expect(url).toContain("wind_gusts_10m");
    expect(url).toContain("forecast_hours=12");
  });

  it("keeps missing values as null", () => {
    const hours = parseForecast(sample);
    expect(hours[0]).toEqual({ time: "2027-01-05T10:00", windKnots: 8.2, gustKnots: 14.1, directionDeg: 250 });
    expect(hours[1].windKnots).toBeNull();
  });

  it.each(["wind_speed_10m", "wind_gusts_10m", "wind_direction_10m"] as const)(
    "never guesses a missing %s: the hour gets no verdict",
    (field) => {
      const [gap] = parseForecast({ hourly: { ...sample.hourly, [field]: [null, null] } });
      const [absent] = parseForecast({ hourly: { ...sample.hourly, [field]: undefined } });
      const calm: [SailorThresholds, Boat, WaterBody] = [
        { maxWindBft: 12, maxGustBft: 12 },
        { canReef: true, maxWindBft: 12 },
        { kind: "lake", offshoreSector: null, offshoreMaxBft: 12 },
      ];
      expect(verdictForHour(gap, ...calm).verdict).toBe("no-data");
      expect(verdictForHour(absent, ...calm).verdict).toBe("no-data");
    },
  );

  it("returns an empty list and logs the cause on an HTTP error", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const limited = vi.fn().mockResolvedValue(new Response("", { status: 429 }));
    expect(await fetchForecast(1, 2, 12, limited as unknown as typeof fetch)).toEqual([]);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("429"));
    log.mockRestore();
  });

  it("gives the request a timeout", async () => {
    const ok = vi.fn().mockResolvedValue(Response.json(sample));
    await fetchForecast(1, 2, 12, ok);
    expect(ok).toHaveBeenCalledWith(expect.any(String), { signal: expect.any(AbortSignal) as AbortSignal });
  });

  it("returns an empty list when the request fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failing = vi.fn().mockRejectedValue(new Error("offline"));
    expect(await fetchForecast(1, 2, 12, failing as unknown as typeof fetch)).toEqual([]);
    log.mockRestore();
  });
});
