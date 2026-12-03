import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("la page affiche la réponse de l'API", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Bonjour, Nuit de l'Info !")).toBeVisible();
  await page.getByLabel("Votre prénom").fill("Ada");
  await page.getByRole("button", { name: "Saluer" }).click();
  await expect(page.getByText("Bonjour, Ada !")).toBeVisible();
});

test("la page n'a pas de problème d'accessibilité", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Bonjour")).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("sans animations (prefers-reduced-motion), la page reste utilisable et sans erreur", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test("une URL inconnue renvoie l'application", async ({ page }) => {
  await page.goto("/une/page/quelconque");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
