import { describe, expect, it } from "vitest";
import { authErrorMessage } from "./authErrors";

describe("authErrorMessage", () => {
  it("translates known Supabase codes", () => {
    expect(authErrorMessage({ code: "email_not_confirmed" })).toContain("potwierdź adres e-mail");
  });

  it.each([{ code: "something_new" }, { code: null }, {}])("falls back to a generic message: %o", (error) => {
    expect(authErrorMessage(error)).toBe("Coś poszło nie tak. Spróbuj ponownie.");
  });
});
