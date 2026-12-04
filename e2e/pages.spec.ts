import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openMenu } from "./menu";

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
  const overflow = await page
    .locator(".page")
    .evaluate((sheet) => sheet.scrollWidth - sheet.clientWidth);
  expect(overflow).toBe(0);
}

const tool = (page: Page) => page.getByRole("region", { name: "Outil de l'explorateur" });
const press = (page: Page, name: string | RegExp) =>
  tool(page).getByRole("button", { name }).click();

test("la page Sources cite ses sources et dit ce qui est simulé", async ({ page }) => {
  await page.goto("/#sources");
  const row = (story: string | RegExp) =>
    page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: story }) });
  await expect(row("12 litres d'eau par jour").getByText("Vrai", { exact: true })).toBeVisible();
  await expect(row("Un homme seul").getByText("Inspiré du réel")).toBeVisible();
  await expect(page.getByRole("region", { name: "Ce qui est simulé" })).toBeVisible();
  // chaque ligne cite au moins une page
  const real = page.locator(".sources-row");
  expect(await real.count()).toBeGreaterThan(8);
  for (const fact of await real.all()) {
    await expect(fact.getByRole("link").first()).toHaveAttribute("href", /^https:/);
  }
});

// à part : enchaîné au test précédent, ce contrôle fait planter le Firefox de Playwright
test("la page Sources est accessible", async ({ page }) => {
  await page.goto("/#sources");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectAccessible(page);
});

test("sans journée commencée, l'équipe montre un exemple et le dit", async ({ page }) => {
  await page.goto("/#equipe");
  await expect(page.getByText("Voici une journée d'exemple")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Il a besoin d'aide." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Même outil, autre désert" })).toBeVisible();
  await expectAccessible(page);
});

test("l'équipe suit la journée du visiteur, coupure comprise", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await press(page, "Commencer la journée");
  await press(page, /L'allumer 2 h par jour/);
  await press(page, /Nettoyer moi-même/);
  await press(page, "Passer le test");
  await press(page, "Arriver");
  await press(page, /Finir les mesures/);
  await press(page, "Arriver");
  await page.evaluate(() => {
    location.hash = "equipe";
  });
  await expect(page.getByRole("heading", { name: "Sans nouvelles depuis 1 h." })).toBeVisible();
  await expect(page.getByText("Voici une journée d'exemple")).toBeHidden();
  await expect(page.getByRole("cell", { name: /nettoyé les panneaux lui-même/ })).toBeVisible();
  await expect(page.getByText("Radio allumée 2 h par jour, le soir.")).toBeVisible();
  // la suite n'est pas dévoilée
  await expect(page.getByText("vipère")).toBeHidden();
  await expectAccessible(page);

  // la journée a attendu
  await page.getByRole("link", { name: "Retour à la journée" }).click();
  await expect(tool(page).getByRole("heading", { name: "Un réservoir fuit." })).toBeVisible();
});

test("on va d'une page à l'autre sans perdre sa journée", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await press(page, "Commencer la journée");
  for (const name of ["Son capteur", "Son équipe", "Tiré du réel"]) {
    await openMenu(page);
    await page.getByRole("link", { name }).press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("link", { name: "Retour à la journée" }).click();
    await expect(
      tool(page).getByRole("heading", { name: "Sac prêt, sauf la radio." }),
    ).toBeVisible();
  }
});

test("le décor ne déforme pas les pages ouvertes depuis la journée", async ({ page }) => {
  const layout = () =>
    page.evaluate(() =>
      [...document.querySelectorAll(".page *")].map((e) => Math.round(e.getBoundingClientRect().x)),
    );
  for (const [name, hash] of [
    ["Son équipe", "#equipe"],
    ["Tiré du réel", "#sources"],
  ] as const) {
    await page.goto(`/?${name}${hash}`);
    await expect(page.locator(".page h1")).toBeVisible();
    const direct = await layout();
    await page.goto(`/?journee-${hash.slice(1)}`);
    await page.locator(".scene[data-ready]").waitFor({ state: "attached" });
    await openMenu(page);
    await page.getByRole("link", { name }).press("Enter");
    await page.locator(".page.covering").waitFor();
    expect(await layout()).toEqual(direct);
  }
});
