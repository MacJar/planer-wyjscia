import type { SupabaseClient } from "@supabase/supabase-js";
import type { Boat, ExperienceLevel, SailorThresholds, WaterBody } from "@/lib/verdict/types";
import { DEFAULT_THRESHOLDS } from "@/lib/verdict/types";

export interface ProfileRow {
  experience_level: ExperienceLevel;
  max_wind_bft: number;
  max_gust_bft: number;
}
export interface BoatRow {
  id: string;
  name: string;
  boat_type: string;
  can_reef: boolean;
  max_wind_bft: number;
}
export interface WaterRow {
  id: string;
  name: string;
  kind: "lake" | "sea";
  latitude: number;
  longitude: number;
  offshore_from_deg: number | null;
  offshore_to_deg: number | null;
  offshore_max_bft: number;
}

/**
 * A failed read must not look like "no data yet": falling back to default thresholds could be
 * looser than the sailor's own and turn a "stay" hour green.
 */
function assertRead(what: string, error: { message: string } | null) {
  if (error) throw new Error(`Nie udało się odczytać danych (${what}): ${error.message}`);
}

export async function getProfile(db: SupabaseClient, userId: string): Promise<ProfileRow> {
  const { data, error } = await db
    .from("sailor_profiles")
    .select("experience_level,max_wind_bft,max_gust_bft")
    .eq("user_id", userId)
    .maybeSingle();
  assertRead("profil", error);
  if (data) return data;
  const d = DEFAULT_THRESHOLDS.beginner;
  return { experience_level: "beginner", max_wind_bft: d.maxWindBft, max_gust_bft: d.maxGustBft };
}

export async function listBoats(db: SupabaseClient): Promise<BoatRow[]> {
  const { data, error } = await db.from("boats").select("id,name,boat_type,can_reef,max_wind_bft").order("created_at");
  assertRead("łodzie", error);
  return data ?? [];
}

export async function listWaterBodies(db: SupabaseClient): Promise<WaterRow[]> {
  const { data, error } = await db
    .from("water_bodies")
    .select("id,name,kind,latitude,longitude,offshore_from_deg,offshore_to_deg,offshore_max_bft")
    .order("created_at");
  assertRead("akweny", error);
  return data ?? [];
}

export const toThresholds = (p: ProfileRow): SailorThresholds => ({
  maxWindBft: p.max_wind_bft,
  maxGustBft: p.max_gust_bft,
});
export const toBoat = (b: BoatRow): Boat => ({ canReef: b.can_reef, maxWindBft: b.max_wind_bft });
export const toWaterBody = (w: WaterRow): WaterBody => ({
  kind: w.kind,
  offshoreSector:
    w.offshore_from_deg != null && w.offshore_to_deg != null ? [w.offshore_from_deg, w.offshore_to_deg] : null,
  offshoreMaxBft: w.offshore_max_bft,
});
