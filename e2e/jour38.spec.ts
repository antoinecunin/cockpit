import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const tool = (page: Page) => page.getByRole("region", { name: "Outil de l'explorateur" });
const press = (page: Page, name: string | RegExp) =>
  tool(page).getByRole("button", { name }).click();
const heading = (page: Page, name: string | RegExp) =>
  expect(tool(page).getByRole("heading", { name })).toBeVisible();
const chapter = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Moments de la journée" })
    .getByRole("button", { name, exact: true });

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("le jour 38 se joue directement, jusqu'au bout", async ({ page }) => {
  await page.goto("/");
  await chapter(page, "Jour 38").click();
  await expect(chapter(page, "Jour 38")).toHaveAttribute("aria-pressed", "true");
  await heading(page, "Bonne route.");
  await press(page, "Marcher");
  await heading(page, "Tempête ? Pas sûr.");
  await expectAccessible(page);
  await press(page, /Rester assis/);
  await heading(page, "Couvrez la bouche");
  await expectAccessible(page);
  await press(page, "C'est fait");
  await heading(page, "« On est là. »");
  await expectAccessible(page);
  await press(page, "Rester en ligne");
  await heading(page, "Rien à signaler.");
  await press(page, "Le ranger");
  await heading(page, "Du sable partout.");
  await expectAccessible(page);
});

test("finir les mesures donne l'heure du vent, et un abri", async ({ page }) => {
  await page.goto("/");
  await chapter(page, "Sortie").click();
  await press(page, "Arriver");
  await press(page, /Finir les mesures/);
  await chapter(page, "Soir").click();
  await press(page, "Passer le test");
  await expect(tool(page).getByText("À midi")).toBeVisible();
  await press(page, /Partir demain/);
  await chapter(page, "Jour 38").click();
  await heading(page, "Allez doucement.");
  await press(page, "Marcher");
  await heading(page, "Arrêtez-vous ici.");
  await press(page, /Marcher encore une heure/);
  await heading(page, "Restez là");
  await press(page, "Je reste");
  await press(page, "Le ranger");
  await heading(page, "À l'abri.");
});

test("rejouer change la météo, et l'adresse peut la redonner", async ({ page }) => {
  await page.goto("/?graine=1");
  await chapter(page, "Sortie").click();
  await press(page, "Arriver");
  await press(page, /Finir les mesures/);
  await chapter(page, "Soir").click();
  await press(page, "Passer le test");
  await expect(tool(page).getByText("Aucun")).toBeVisible();
  await press(page, /Attendre un jour/);
  await chapter(page, "Jour 38").click();
  await press(page, /Préparer le voyage/);
  await press(page, "Le ranger");
  await heading(page, "J'aurais pu partir.");
  await press(page, "Essayer d'autres choix");
  await heading(page, "Partez avant 8 h.");
  await chapter(page, "Jour 38").click();
  await press(page, "Marcher");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("12 h 30");
});

test("l'équipe s'inquiète quand la radio est éteinte", async ({ page }) => {
  await page.goto("/");
  await press(page, "Commencer la journée");
  await press(page, /L'allumer 2 h par jour/);
  await chapter(page, "Jour 38").click();
  await press(page, "Marcher");
  await press(page, /Monter l'abri/);
  await press(page, "Je reste");
  await heading(page, "L'équipe ne sait rien.");
  await page.evaluate(() => {
    location.hash = "equipe";
  });
  await expect(page.getByRole("heading", { name: /Sans nouvelles depuis 7\sh/ })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Rien. Radio éteinte." }).first()).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("link", { name: "Retour à la journée" }).click();
  await press(page, /Allumer la radio/);
  await press(page, "Le ranger");
  await heading(page, "Juste à temps.");
});
