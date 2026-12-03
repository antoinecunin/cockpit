import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const chapter = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Moments de la journée" })
    .getByRole("button", { name, exact: true });
const tool = (page: Page) => page.getByRole("region", { name: "Outil de l'explorateur" });
const press = (page: Page, name: string | RegExp) =>
  tool(page).getByRole("button", { name }).click();

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("la journée se joue du matin au bilan", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(tool(page).getByRole("heading", { name: "Partez avant 8 h." })).toBeVisible();
  await press(page, "Régler la radio");
  await press(page, /Emporter un panneau/);
  await press(page, /Envoyer CH2019/);
  await press(page, "Passer le test");
  await press(page, "Arriver");
  await expect(tool(page).getByRole("heading", { name: "Faites demi-tour." })).toBeVisible();
  await press(page, /Finir le relevé/);
  await press(page, "Arriver");
  await press(page, "Carte");
  await expect(tool(page).getByText("Carte ? Non, pas maintenant.")).toBeVisible();
  await press(page, "Aller à l'ombre");
  await press(page, "J'y suis");
  await press(page, "C'est fait");
  await press(page, "C'est bu");
  await press(page, "Passer le test");
  // rester au soleil a eu une conséquence
  await expect(tool(page).getByRole("heading", { name: /vous demain/ })).toBeVisible();
  await press(page, /Repousser d'un jour/);
  await press(page, "Je reste dedans");
  await press(page, "Bonne nuit");
  await expect(tool(page).getByRole("heading", { name: "Votre jour 37" })).toBeVisible();
  await expect(tool(page).getByText("repoussé")).toBeVisible();
  expect(errors).toEqual([]);
});

test("la marche avance toute seule jusqu'à la balise", async ({ page }) => {
  await page.goto("/");
  await chapter(page, "Balise").click();
  await expect(tool(page).getByRole("heading", { name: "Cap sur la balise." })).toBeVisible();
  await expect(tool(page).getByRole("heading", { name: "Faites demi-tour." })).toBeVisible({
    timeout: 15_000,
  });
});

test("aucun chapitre n'a de problème d'accessibilité", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const name of ["Matin", "Balise", "15 h", "Soir", "Nuit"]) {
    await chapter(page, name).click();
    await expect(chapter(page, name)).toHaveAttribute("aria-pressed", "true");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, name).toEqual([]);
  }
});

test("Gil parle, en dit plus, et se tait quand on le lui demande", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const gil = page.getByRole("button", { name: "Gil, le corbeau" });
  await expect(gil).toBeVisible({ timeout: 20_000 });
  await chapter(page, "Soir").click();
  await expect(page.getByText("Ces arbres sont morts il y a des siècles.")).toBeVisible();
  await page.getByRole("button", { name: "Dis-m'en plus" }).click();
  await expect(page.getByText("Une rivière passait ici.")).toBeVisible();
  await page.getByRole("button", { name: "Chut" }).click();
  await chapter(page, "Balise").click();
  await press(page, "Arriver");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("à 1,5 km du camp");
  await expect(page.getByText("Bec ouvert")).toBeHidden();
});

test("une URL inconnue renvoie l'application", async ({ page }) => {
  await page.goto("/une/page/quelconque");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
