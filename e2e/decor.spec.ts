import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const things = (page: Page) => page.getByRole("group", { name: "Objets du décor" });
const thing = (page: Page, name: string) => things(page).getByRole("button", { name });
const chapter = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(thing(page, "La tente")).toBeVisible({ timeout: 30_000 });
});

test("un clic sur un objet fait parler Gil, puis ouvre le carnet", async ({ page }) => {
  await thing(page, "La tente").click();
  await expect(page.getByText("Son plus proche voisin, c'est moi.")).toBeVisible();
  await page.getByRole("button", { name: "Dis-m'en plus" }).click();
  const notebook = page.getByRole("dialog", { name: "La tente" });
  await expect(notebook).toBeVisible();
  await expect(notebook.getByRole("link")).toHaveAttribute("href", /stephanelevin\.com/);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);

  // un clic dehors ferme la page
  await page.mouse.click(5, 5);
  await expect(notebook).toBeHidden();
  await expect(thing(page, "La tente")).toBeFocused();
});

test("tout se fait au clavier, et le focus revient sur l'objet", async ({ page }) => {
  await thing(page, "Le petit robot").focus();
  await page.keyboard.press("Enter");
  const more = page.getByRole("button", { name: "Dis-m'en plus" });
  await expect(more).toBeVisible();
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Le petit robot" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(thing(page, "Le petit robot")).toBeFocused();
});

test("rien à cliquer en chemin ni quand l'explorateur est épuisé", async ({ page }) => {
  await chapter(page, "Sortie").click();
  await expect(things(page).getByRole("button")).toHaveCount(0);
  await page.getByRole("button", { name: "Arriver" }).click();
  await expect(thing(page, "La station météo")).toBeVisible();
  await expect(thing(page, "La tente")).toBeHidden();
  await chapter(page, "Après-midi").click();
  await expect(thing(page, "Les réservoirs d'eau")).toBeVisible();
  await page.getByRole("button", { name: /Attendre le soir/ }).click();
  await expect(page.getByText("Je lis trois fois la même ligne")).toBeVisible();
  await expect(things(page).getByRole("button")).toHaveCount(0);
});
