import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { ForecastHour } from "@/lib/verdict/types";
import { loadOuting } from "./outing";

const boat = (id: string, max_wind_bft: number) => ({ id, name: id, boat_type: "", can_reef: true, max_wind_bft });
const water = (id: string, latitude: number) => ({
  id,
  name: id,
  kind: "lake",
  latitude,
  longitude: 20,
  offshore_from_deg: null,
  offshore_to_deg: null,
  offshore_max_bft: 4,
});

function dbWith(tables: Record<string, unknown>, failing?: string): SupabaseClient {
  const from = (table: string) => {
    const result = { data: tables[table], error: table === failing ? { message: "timeout" } : null };
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: () => Promise.resolve(result),
      order: () => Promise.resolve(result),
    };
    return query;
  };
  return { from } as unknown as SupabaseClient;
}

const tables = {
  sailor_profiles: { experience_level: "advanced", max_wind_bft: 5, max_gust_bft: 6 },
  boats: [boat("mala", 2), boat("duza", 6)],
  water_bodies: [water("jezioro", 53), water("zalew", 52)],
};
const windy: ForecastHour[] = [{ time: "2027-01-05T10:00", windKnots: 12, gustKnots: 14, directionDeg: 270 }];
const nothing = { boatId: null, waterId: null };

describe("loadOuting", () => {
  it("assesses the first boat and water body when nothing is selected", async () => {
    const outing = await loadOuting(dbWith(tables), "u1", nothing, () => Promise.resolve(windy));
    expect(outing).toMatchObject({ status: "assessed", boat: { id: "mala" }, water: { id: "jezioro" } });
    expect(outing.status === "assessed" && outing.assessment.current.verdict).toBe("stay");
  });

  it("uses the selected boat and asks for the forecast of the selected water body", async () => {
    const forecastFor = vi.fn().mockResolvedValue(windy);
    const outing = await loadOuting(dbWith(tables), "u1", { boatId: "duza", waterId: "zalew" }, forecastFor);
    expect(forecastFor).toHaveBeenCalledWith(52, 20);
    expect(outing.status === "assessed" && outing.assessment.current.verdict).toBe("go");
  });

  it.each([
    [{ boatId: "sprzedana", waterId: "zalew" }, "boat"],
    [{ boatId: "duza", waterId: "usuniety" }, "water"],
  ])("gives no verdict for a selection the sailor does not have: %j", async (selection, missing) => {
    const forecastFor = vi.fn();
    const outing = await loadOuting(dbWith(tables), "u1", selection, forecastFor);
    expect(outing).toMatchObject({ status: "unknown-selection", missing });
    expect(outing).not.toHaveProperty("assessment");
    expect(forecastFor).not.toHaveBeenCalled();
  });

  it.each(["boats", "water_bodies"])("is incomplete without %s and does not fetch a forecast", async (table) => {
    const forecastFor = vi.fn();
    const outing = await loadOuting(dbWith({ ...tables, [table]: [] }), "u1", nothing, forecastFor);
    expect(outing.status).toBe("incomplete");
    expect(forecastFor).not.toHaveBeenCalled();
  });

  it.each(["sailor_profiles", "boats", "water_bodies"])("fails when %s cannot be read", async (table) => {
    await expect(loadOuting(dbWith(tables, table), "u1", nothing, () => Promise.resolve(windy))).rejects.toThrow();
  });
});
