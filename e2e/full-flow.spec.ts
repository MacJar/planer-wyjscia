import { expect, test, type Page } from "@playwright/test";

const password = "E2e-Test-Passw0rd!";

async function signUpAndIn(page: Page, name: string) {
  const email = `e2e-${name}-${Date.now()}@example.com`;
  await page.request.post("/api/auth/signup", { form: { email, password } });
  await page.request.post("/api/auth/signin", { form: { email, password } });
}

// US-01, US-02, US-03 and FR-002..FR-006 as one sailor's session. Stubbed forecast: wind 3°B, gusts 5°B from 270°.
test("profile, boat and water body drive the verdict; edits and deletion take effect", async ({ page }) => {
  await signUpAndIn(page, "flow");

  await page.goto("/profile");
  await page.getByLabel("Poziom doświadczenia").selectOption("intermediate");
  await expect(page.getByLabel("Maks. porywy (°B)")).toHaveValue("5");
  await page.getByLabel("Maks. porywy (°B)").fill("4");
  await page.getByRole("button", { name: "Zapisz" }).click();
  await expect(page.getByText("Zapisano.")).toBeVisible();
  await expect(page.getByLabel("Maks. porywy (°B)")).toHaveValue("4");

  await page.goto("/boats");
  await page.getByPlaceholder("np. Omega Basia").fill("Omega");
  await page.getByRole("button", { name: "Dodaj łódź" }).click();
  await expect(page.getByText("Zapisano łódź.")).toBeVisible();

  await page.goto("/water-bodies");
  await page.getByPlaceholder("np. Zatoka Pucka").fill("Zatoka");
  // Six decimals, as pasted from a map application.
  await page.getByPlaceholder("54.6942").fill("54.694213");
  await page.getByPlaceholder("18.4486").fill("18.448617");
  await page.getByRole("button", { name: "Dodaj akwen" }).click();
  await expect(page.getByText("Zapisano akwen.")).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByTestId("verdict-label")).toContainText("Płyniemy z refem");
  await expect(page.getByTestId("verdict-card")).toContainText("Porywy 5°B przekraczają Twój próg 4°B");
  await expect(page.locator("ol > li")).toHaveCount(12);

  await page.goto("/water-bodies");
  const saved = page.locator("ul > li").first();
  await saved.getByText("Zmień").click();
  await saved.getByLabel("Od lądu: od °").fill("225");
  await saved.getByLabel("do °", { exact: true }).fill("315");
  await saved.getByLabel("Próg od lądu °B").fill("2");
  await saved.getByRole("button", { name: "Zapisz" }).click();
  await expect(page.getByText("Zapisano akwen.")).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByTestId("verdict-label")).toContainText("Zostajemy");
  await expect(page.getByTestId("verdict-card")).toContainText("Wiatr od lądu");

  // An old link to a boat the sailor no longer has must not answer for another one.
  await page.goto("/dashboard?boat=00000000-0000-4000-8000-000000000000");
  await expect(page.getByText("Nie masz łodzi z tego linku.")).toBeVisible();
  await expect(page.getByTestId("verdict-label")).toHaveCount(0);

  await page.goto("/boats");
  await page.getByText("Zmień").click();
  await page.getByRole("button", { name: "Usuń" }).click();
  await expect(page.getByText("Usunięto łódź.")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText("dodaj co najmniej jedną łódź")).toBeVisible();
});

// Risk #5: isolation is enforced by RLS, so another sailor's row is invisible.
test("a sailor does not see another sailor's boats", async ({ browser }) => {
  const first = await (await browser.newContext()).newPage();
  await signUpAndIn(first, "owner");
  await first.goto("/boats");
  await first.getByPlaceholder("np. Omega Basia").fill("Tajna łódź");
  await first.getByRole("button", { name: "Dodaj łódź" }).click();
  await expect(first.getByText("Zapisano łódź.")).toBeVisible();

  const second = await (await browser.newContext()).newPage();
  await signUpAndIn(second, "stranger");
  await second.goto("/boats");
  await expect(second.getByText("Nie masz jeszcze łodzi.")).toBeVisible();
});

test("a used confirmation link takes a signed-in sailor to the dashboard, not to an error", async ({ page }) => {
  await signUpAndIn(page, "link");
  await page.goto("/auth/callback?error=access_denied&error_code=otp_expired");
  await expect(page).toHaveURL(/\/dashboard$/);
});

// Risk #3: phase 1 of context/changes/refactor-opportunities/plan.md.
test("when the forecast is down the dashboard says 'brak danych' and shows no hours", async ({ page }) => {
  await signUpAndIn(page, "down");
  await page.goto("/boats");
  await page.getByPlaceholder("np. Omega Basia").fill("Omega");
  await page.getByRole("button", { name: "Dodaj łódź" }).click();
  await expect(page.getByText("Zapisano łódź.")).toBeVisible();
  await page.goto("/water-bodies");
  await page.getByPlaceholder("np. Zatoka Pucka").fill("Bez prognozy");
  await page.getByPlaceholder("54.6942").fill("0");
  await page.getByPlaceholder("18.4486").fill("0");
  await page.getByRole("button", { name: "Dodaj akwen" }).click();
  await expect(page.getByText("Zapisano akwen.")).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByTestId("verdict-label")).toContainText("Brak danych");
  await expect(page.getByTestId("verdict-card")).not.toContainText("Płyniemy");
  await expect(page.locator("ol > li")).toHaveCount(0);
  await expect(page.getByText("Open-Meteo.com (CC BY 4.0)")).toBeVisible();
});
