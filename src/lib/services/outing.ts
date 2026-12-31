import type { SupabaseClient } from "@supabase/supabase-js";
import { assessOuting, type OutingAssessment } from "@/lib/outing/outing";
import type { ForecastHour } from "@/lib/verdict/types";
import {
  type BoatRow,
  getProfile,
  listBoats,
  listWaterBodies,
  type ProfileRow,
  toBoat,
  toThresholds,
  toWaterBody,
  type WaterRow,
} from "./sailing";

export interface Selection {
  boatId: string | null;
  waterId: string | null;
}

interface SailorChoices {
  profile: ProfileRow;
  boats: BoatRow[];
  waters: WaterRow[];
}

export type Outing = SailorChoices &
  /** The sailor has no boat or no water body yet. */
  (
    | { status: "incomplete" }
    /** The address names a boat or water body the sailor does not have, e.g. an old link. */
    | { status: "unknown-selection"; missing: "boat" | "water" }
    | { status: "assessed"; boat: BoatRow; water: WaterRow; assessment: OutingAssessment }
  );

/** `db` must carry the sailor's session: boats and water bodies are filtered by RLS alone. */
export async function loadOuting(
  db: SupabaseClient,
  userId: string,
  { boatId, waterId }: Selection,
  forecastFor: (latitude: number, longitude: number) => Promise<ForecastHour[]>,
): Promise<Outing> {
  const [profile, boats, waters] = await Promise.all([getProfile(db, userId), listBoats(db), listWaterBodies(db)]);
  const choices = { profile, boats, waters };
  if (boats.length === 0 || waters.length === 0) return { ...choices, status: "incomplete" };
  const boat = pick(boats, boatId);
  const water = pick(waters, waterId);
  // Never answer for another boat or water body than the one asked about.
  if (!boat) return { ...choices, status: "unknown-selection", missing: "boat" };
  if (!water) return { ...choices, status: "unknown-selection", missing: "water" };

  const forecast = await forecastFor(water.latitude, water.longitude);
  const assessment = assessOuting({
    sailor: toThresholds(profile),
    boat: toBoat(boat),
    water: toWaterBody(water),
    forecast,
  });
  return { ...choices, status: "assessed", boat, water, assessment };
}

const pick = <T extends { id: string }>(items: T[], id: string | null) =>
  id == null ? items.at(0) : items.find((item) => item.id === id);
