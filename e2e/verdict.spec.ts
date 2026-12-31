import { expect, test } from "@playwright/test";

// Risks #1, #3, #4 from context/foundation/test-plan.md: a gusty forecast must never show "płyniemy",
// and a boat that cannot reef must get "zostajemy".
test("gusty forecast on a non-reefable boat gives 'zostajemy', never 'płyniemy'", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  const password = "E2e-Test-Passw0rd!";
  await page.request.post("/api/auth/signup", { form: { email, password } });
  await page.request.post("/api/auth/signin", { form: { email, password } });

  await page.goto("/boats");
  await page.getByPlaceholder("np. Omega Basia").fill("Laser bez refu");
  await page.getByLabel("łódź można zrefować").uncheck();
  await page.getByRole("button", { name: "Dodaj łódź" }).click();
  await expect(page.getByText("Zapisano łódź.")).toBeVisible();

  await page.goto("/water-bodies");
  await page.getByPlaceholder("np. Zatoka Pucka").fill("Jezioro testowe");
  await page.getByPlaceholder("54.6942").fill("53.9");
  await page.getByPlaceholder("18.4486").fill("21.6");
  await page.getByRole("button", { name: "Dodaj akwen" }).click();
  await expect(page.getByText("Zapisano akwen.")).toBeVisible();

  await page.goto("/dashboard");
  const label = page.getByTestId("verdict-label");
  await expect(label).toContainText("Zostajemy");
  await expect(label).not.toContainText("Płyniemy");
  await expect(page.getByTestId("verdict-card")).toContainText("zrefować");
  await expect(page.getByText("Open-Meteo.com (CC BY 4.0)")).toBeVisible();
});
