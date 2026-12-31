import { z } from "zod";

/** A cleared field arrives as "", which Number() turns into 0: a real threshold, or a point in the Atlantic. */
const required = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : v), schema);

const bft = required(z.coerce.number().int().min(0).max(12));
const optDeg = z.preprocess(
  (v) => (v === "" || v == null ? null : v),
  z.coerce.number().int().min(0).max(359).nullable(),
);

export const profileSchema = z.object({
  experience_level: z.enum(["beginner", "intermediate", "advanced"]),
  max_wind_bft: bft,
  max_gust_bft: bft,
});

export const boatSchema = z.object({
  name: z.string().trim().min(1).max(80),
  boat_type: z.string().trim().max(80).default(""),
  can_reef: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  max_wind_bft: bft,
});

export const waterSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    kind: z.enum(["lake", "sea"]),
    latitude: required(z.coerce.number().min(-90).max(90)),
    longitude: required(z.coerce.number().min(-180).max(180)),
    offshore_from_deg: optDeg,
    offshore_to_deg: optDeg,
    offshore_max_bft: bft,
  })
  .refine((w) => (w.offshore_from_deg == null) === (w.offshore_to_deg == null), {
    error: "Podaj oba kierunki sektora od lądu albo żaden",
  });

export const credentialsSchema = z.object({
  email: z.email({ pattern: z.regexes.html5Email }),
  password: z.string().min(1),
});

export const formToObject = (fd: FormData) => Object.fromEntries(fd.entries());

export const field = (fd: FormData, name: string): string => {
  const v = fd.get(name);
  return typeof v === "string" ? v : "";
};
