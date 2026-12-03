import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const live = (page: Page) => page.getByRole("region", { name: "Grelot en direct" });
const button = (page: Page, name: string) => page.getByRole("button", { name });

test("les mesures avancent toutes seules, et s'arrêtent en pause", async ({ page }) => {
  await page.goto("/#capteur");
  await expect(page.getByRole("heading", { level: 1, name: "Grelot" })).toBeVisible();
  const before = await live(page).getByText("Jour 37").textContent();
  await expect(live(page).getByText("Jour 37")).not.toHaveText(before ?? "");
  await button(page, "Mettre en pause").click();
  const paused = await live(page).innerText();
  await page.waitForTimeout(1500);
  expect(await live(page).innerText()).toBe(paused);
});

test("le dépassement se déclenche au clavier, sans défiler, puis se calme", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#capteur");
  const surge = button(page, "Simuler un dépassement");
  await expect(surge).toBeInViewport({ ratio: 1 });
  await surge.focus();
  await page.keyboard.press("Enter");
  await expect(live(page).getByRole("heading", { name: "À l'ombre" })).toBeVisible({
    timeout: 500,
  });
  await expect(page.getByRole("alert")).toContainText("L'équipe est prévenue.");
  await expect(live(page).getByRole("heading", { name: "Tout va bien" })).toBeVisible({
    timeout: 40_000,
  });
  await expect(page.getByRole("status")).toContainText("Grelot s'est calmé");
  expect(errors).toEqual([]);
});

test("sans réseau, le message attend puis part", async ({ page }) => {
  await page.goto("/#capteur");
  const cut = button(page, "Couper le réseau");
  await cut.click();
  await expect(cut).toHaveAttribute("aria-pressed", "true");
  await button(page, "Simuler un dépassement").click();
  await expect(live(page)).toContainText("le message attend");
  await expect(page.getByText("En attente du réseau")).toBeVisible();
  await cut.click();
  await expect(live(page)).toContainText("L'équipe est prévenue");
  await expect(page.getByText("En attente du réseau")).toBeHidden();
});

/** Sans le lien de retour, commun à toutes les pages : il est posé par `Root.tsx`. */
const problems = async (page: Page) =>
  (await new AxeBuilder({ page }).exclude(".page > a").analyze()).violations;

test("aucun problème d'accessibilité, au calme comme en alerte", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#capteur");
  await button(page, "Mettre en pause").click();
  expect(await problems(page)).toEqual([]);
  await button(page, "Simuler un dépassement").click();
  await button(page, "Mettre en pause").click();
  expect(await problems(page)).toEqual([]);
});
