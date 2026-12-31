import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { DEFAULT_THRESHOLDS } from "@/lib/verdict/types";
import { getProfile, toThresholds } from "./sailing";

const dbReturning = (result: { data: unknown; error: { message: string } | null }) => {
  const query = { select: () => query, eq: () => query, maybeSingle: () => Promise.resolve(result) };
  return { from: () => query } as unknown as SupabaseClient;
};

describe("getProfile", () => {
  it("gives beginner thresholds to a sailor who has not saved a profile yet", async () => {
    const profile = await getProfile(dbReturning({ data: null, error: null }), "u1");
    expect(toThresholds(profile)).toEqual(DEFAULT_THRESHOLDS.beginner);
  });

  it("fails instead of guessing thresholds when the read fails", async () => {
    await expect(getProfile(dbReturning({ data: null, error: { message: "timeout" } }), "u1")).rejects.toThrow(
      "profil",
    );
  });
});
