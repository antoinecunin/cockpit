import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const hour = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("l'outil s'adapte au moment de la journée", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  const tool = page.getByRole("region", { name: "Outil de l'explorateur" });
  await expect(tool.getByRole("heading", { name: "Partez avant 8 h." })).toBeVisible();
  await hour(page, "15 h").click();
  await expect(tool.getByRole("heading", { name: "Buvez" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("15 h, au camp");
  expect(errors).toEqual([]);
});

test("les boutons de l'outil font avancer la journée", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Je pars" }).click();
  await expect(page.getByRole("heading", { name: "Faites demi-tour." })).toBeVisible();
});

test("aucun moment n'a de problème d'accessibilité, même sans animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const name of ["6 h 20", "10 h 30", "15 h", "19 h 20", "23 h"]) {
    await hour(page, name).click();
    await expect(hour(page, name)).toHaveAttribute("aria-pressed", "true");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, name).toEqual([]);
  }
});

test("Gil parle, en dit plus, et se tait quand on le lui demande", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const gil = page.getByRole("button", { name: "Gil, le corbeau" });
  await expect(gil).toBeVisible({ timeout: 20_000 });
  await hour(page, "19 h 20").click();
  await expect(page.getByText("Ces arbres sont morts il y a des siècles.")).toBeVisible();
  await page.getByRole("button", { name: "Dis-m'en plus" }).click();
  await expect(page.getByText("Une rivière passait ici.")).toBeVisible();
  await page.getByRole("button", { name: "Chut" }).click();
  await hour(page, "10 h 30").click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("10 h 30");
  await expect(page.getByText("Bec ouvert")).toBeHidden();
});

test("une URL inconnue renvoie l'application", async ({ page }) => {
  await page.goto("/une/page/quelconque");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
