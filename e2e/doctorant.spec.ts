import { expect, test } from "@playwright/test";

// Scénario E2E doctorant — exige E2E_EMAIL/E2E_PASSWORD (compte de test créé
// au préalable) + APP_URL ou dev server. Les assertions ciblent la persistance
// réelle (rechargement + état), jamais la simple navigation.

const EMAIL = process.env.E2E_EMAIL ?? "";
const PASSWORD = process.env.E2E_PASSWORD ?? "";
const HAS_CREDS = EMAIL.length > 0 && PASSWORD.length > 0;

test.describe("parcours doctorant", () => {
  test.skip(!HAS_CREDS, "E2E_EMAIL/E2E_PASSWORD requis");

  test.beforeEach(async ({ page }) => {
    await page.goto("/connexion", { waitUntil: "networkidle" });
    // Adapter aux sélecteurs réels du formulaire d'auth.
    await page.locator("input[type=email]").fill(EMAIL);
    await page.locator("input[type=password]").fill(PASSWORD);
    await page.getByRole("button", { name: /connexion|se connecter/i }).click();
    await page.waitForURL(/dashboard|onboarding/, { timeout: 90_000 });
  });

  test("login → dashboard accessible", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.locator("main, section").first()).toBeVisible();
  });

  test("bibliothèque → ajout manuel → persistance après reload", async ({ page }) => {
    await page.goto("/bibliotheque", { waitUntil: "networkidle" });
    const title = `E2E Article ${Date.now()}`;

    const form = page.locator("form").filter({ has: page.locator("input[required]") }).first();
    await form.locator("input[required]").fill(title);
    const saved = page.waitForResponse((r) => r.url().includes("/api/library/articles") && r.request().method() === "POST");
    await form.locator("button[type=submit]").first().click();
    expect((await saved).ok()).toBe(true);

    await page.goto("/bibliotheque", { waitUntil: "networkidle" });
    await expect(page.getByText(title).first()).toBeVisible();
  });

  test("notebook → création note → persistance", async ({ page }) => {
    await page.goto("/notebook", { waitUntil: "networkidle" });
    const title = `Note E2E ${Date.now()}`;

    const created = page.waitForResponse((r) => r.url().includes("/api/notes") && r.request().method() === "POST");
    await page.locator("aside button").first().click();
    expect((await created).ok()).toBe(true);

    const saved = page.waitForResponse((r) => r.url().includes("/api/notes/") && r.request().method() === "PATCH");
    await page.locator("section input").first().fill(title);
    expect((await saved).ok()).toBe(true);

    await page.goto("/notebook", { waitUntil: "networkidle" });
    await expect(page.getByText(title).first()).toBeVisible();
  });

  test("first-paper → étape 1 : livrable + validation → étape 2 débloquée", async ({ page }) => {
    await page.goto("/first-paper");
    const textarea = page.locator("textarea").first();
    await expect(textarea).toBeVisible();
    await textarea.fill(`Sujet E2E ${Date.now()}`);
    await page.waitForTimeout(2000); // autosave 1.5 s
    await page.getByRole("button", { name: /valider/i }).click();
    await page.waitForTimeout(1000);
    // Étape 2 doit être cliquable après validation.
    const step2 = page.getByRole("button", { name: /revue de littérature|literature/i });
    await expect(step2).toBeEnabled();
  });

  test("paramètres → toggle canal email → consentement persisté", async ({ page }) => {
    await page.goto("/parametres", { waitUntil: "networkidle" });
    const toggle = () => page.locator("input[type=checkbox]").first();
    await expect(toggle()).toBeVisible();

    const was = await toggle().isChecked();
    const saved = page.waitForResponse((r) => r.url().includes("/api/notifications/") && ["PATCH", "PUT", "POST"].includes(r.request().method()));
    await toggle().click();
    expect((await saved).ok()).toBe(true);

    await page.goto("/parametres", { waitUntil: "networkidle" });
    await expect(toggle()).toBeChecked({ checked: !was });

    const restored = page.waitForResponse((r) => r.url().includes("/api/notifications/") && ["PATCH", "PUT", "POST"].includes(r.request().method()));
    await toggle().click();
    await restored;
  });

  test("progression → page charge les agrégats", async ({ page }) => {
    await page.goto("/progression");
    await expect(page.getByText(/analys/i).first()).toBeVisible();
  });

  test("isolation basique — routes protégées sans session → redirect", async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto("/bibliotheque");
    await expect(page).toHaveURL(/connexion|auth/);
    await ctx.close();
  });
});
