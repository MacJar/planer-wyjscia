import { describe, expect, it } from "vitest";
import { boatSchema, credentialsSchema, profileSchema, waterSchema } from "./forms";

const water = {
  name: "Zatoka",
  kind: "sea",
  latitude: "54.7",
  longitude: "18.4",
  offshore_from_deg: "",
  offshore_to_deg: "",
  offshore_max_bft: "4",
};

describe("waterSchema", () => {
  it("reads coordinates from form text", () => {
    expect(waterSchema.parse(water)).toMatchObject({ latitude: 54.7, longitude: 18.4, offshore_from_deg: null });
  });

  it.each(["latitude", "longitude", "offshore_max_bft"])("rejects a cleared %s instead of saving 0", (field) => {
    expect(waterSchema.safeParse({ ...water, [field]: "" }).success).toBe(false);
  });

  it("accepts a real zero", () => {
    expect(waterSchema.parse({ ...water, latitude: "0", longitude: "0" })).toMatchObject({ latitude: 0, longitude: 0 });
  });

  it("rejects half of an offshore sector", () => {
    expect(waterSchema.safeParse({ ...water, offshore_from_deg: "190" }).success).toBe(false);
  });
});

describe("boatSchema", () => {
  it("rejects a cleared wind limit", () => {
    expect(boatSchema.safeParse({ name: "Omega", max_wind_bft: "" }).success).toBe(false);
  });
});

describe("profileSchema", () => {
  it("rejects a cleared threshold", () => {
    const profile = { experience_level: "beginner", max_wind_bft: "3", max_gust_bft: "" };
    expect(profileSchema.safeParse(profile).success).toBe(false);
  });
});

describe("credentialsSchema", () => {
  it.each([
    [{ email: "jan!x@example.com", password: "sekret" }, true],
    [{ email: "to nie adres", password: "sekret" }, false],
    [{ email: "jan@example.com", password: "" }, false],
    [{}, false],
  ])("%j → %s", (form, ok) => {
    expect(credentialsSchema.safeParse(form).success).toBe(ok);
  });
});
