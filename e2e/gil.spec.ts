import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const gil = (page: Page) => page.getByRole("button", { name: /^Gil, le corbeau/ });
const menu = (page: Page) => page.getByRole("group", { name: "Menu de Gil" });
const tool = (page: Page) => page.getByRole("region", { name: "Outil de l'explorateur" });
const chapter = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Moments de la journée" }).getByRole("button", { name });

async function open(page: Page) {
  await page.goto("/");
  await expect(gil(page)).toBeVisible({ timeout: 20_000 });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("au clavier : le menu, une aide juste, puis Échap", async ({ page }) => {
  await open(page);
  await tool(page).getByRole("button", { name: "Commencer la journée" }).click();
  await gil(page).focus();
  await page.keyboard.press("Enter");
  await expect(gil(page)).toHaveAttribute("aria-expanded", "true");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.keyboard.press("Tab");
  await expect(menu(page).getByRole("button", { name: "Aide-moi ici" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Le panneau pèse 1\s*kg/)).toBeVisible();
  await expect(gil(page)).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByText(/Le panneau pèse/)).toBeHidden();
});

test("le réglage et le silence sont retenus d'une visite à l'autre", async ({ page }) => {
  await open(page);
  await gil(page).click();
  await menu(page).getByRole("slider", { name: "Combien il parle" }).press("ArrowRight");
  await expect(menu(page).getByText("et des histoires")).toBeVisible();
  await menu(page).getByRole("button", { name: "Silence" }).click();
  await page.reload();
  await expect(gil(page)).toHaveAccessibleName("Gil, le corbeau, se tait", { timeout: 20_000 });
  await expect(page.getByText("c'est moi le bavard")).toBeHidden();
  // on l'appelle : il répond quand même
  await gil(page).click();
  await expect(menu(page).getByRole("slider")).toHaveValue("2");
  await menu(page).getByRole("button", { name: "Raconte" }).click();
  await expect(page.getByText("Même pour pourrir")).toBeVisible();
});

test("mémoire du navigateur bloquée : il marche quand même", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("bloqué", "SecurityError");
      },
    });
  });
  await open(page);
  await gil(page).click();
  await menu(page).getByRole("button", { name: "Silence" }).click();
  await expect(gil(page)).toHaveAccessibleName("Gil, le corbeau, se tait");
});

test("on hésite entre deux réponses : il propose de comparer", async ({ page }) => {
  await open(page);
  await chapter(page, "Après-midi").click();
  await page.getByRole("button", { name: "Fermer la bulle" }).click();
  const choices = tool(page).locator(".choice");
  for (const i of [0, 1, 0, 1]) await choices.nth(i).hover();
  await expect(page.getByText("Vous avez l'air d'hésiter.")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Aide-moi ici" }).click();
  await expect(page.getByText(/une heure d'effort au soleil/)).toBeVisible();
});

test("trop de clics : il va bouder, et revient quand on l'appelle", async ({ page }) => {
  await open(page);
  // des clics en rafale, comme quelqu'un qui s'acharne
  await gil(page).evaluate((bird: HTMLElement) => {
    for (let i = 0; i < 6; i++) bird.click();
  });
  await expect(gil(page)).toHaveClass(/sulking/);
  await gil(page).click();
  await expect(gil(page)).not.toHaveClass(/sulking/);
  await expect(menu(page)).toBeVisible();
});

test("le mode Clippy insiste, se tait devant l'épuisement, et se quitte", async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  await gil(page).click();
  await menu(page).getByRole("button", { name: "Mode Clippy" }).click();
  await expect(page.getByText(/On dirait que vous essayez/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/Je repose la question/)).toBeVisible({ timeout: 10_000 });

  await chapter(page, "Après-midi").click();
  await tool(page)
    .getByRole("button", { name: /Attendre le soir/ })
    .click();
  await tool(page).getByRole("button", { name: "Carte" }).click();
  // il montre l'ombre, sans ouvrir sa bulle
  await expect(page.getByText("L'ombre, là")).toBeVisible();
  await page.waitForTimeout(8000);
  await expect(page.locator(".gil-bubble:visible")).toHaveCount(0);
  await gil(page).click();
  await menu(page).getByRole("button", { name: "Aide-moi ici" }).click();
  await expect(page.getByText(/Au milieu de la liste/)).toBeVisible();

  await page.getByRole("button", { name: "Quitter le mode Clippy" }).click();
  await expect(page.getByText("N'en parlons plus.")).toBeVisible();
});

test("en chemin, il n'est pas là, mais il répond", async ({ page }) => {
  await open(page);
  await chapter(page, "Sortie").click();
  await expect(gil(page)).toBeHidden();
  await page.getByRole("button", { name: "Appeler Gil" }).click();
  await expect(page.getByText(/35\s*minutes de marche/)).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("un objet du décor interrompt tout, et le carnet ouvert le laisse tranquille", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await open(page);
  const tent = page.getByRole("button", { name: "La tente" });
  const robot = page.getByRole("button", { name: "Le petit robot" });
  const bubble = page.locator(".gil-bubble:not(.gil-menu)");

  // menu ouvert
  await gil(page).click();
  await tent.press("Enter");
  await expect(menu(page)).toBeHidden();
  await expect(page.getByText("Son plus proche voisin, c'est moi.")).toBeVisible();

  // il boude (le premier clic ne compte plus)
  await page.waitForTimeout(2600);
  await gil(page).evaluate((bird: HTMLElement) => {
    for (let i = 0; i < 6; i++) bird.click();
  });
  await expect(gil(page)).toHaveClass(/sulking/);
  await robot.press("Enter");
  await expect(gil(page)).not.toHaveClass(/sulking/);
  await expect(bubble).toBeVisible();

  // il se tait : on lui montre un objet, il répond, puis se rendort
  await page.getByRole("button", { name: "Chut" }).click();
  await expect(gil(page)).toHaveClass(/asleep/);
  await tent.press("Enter");
  await expect(bubble).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(gil(page)).toHaveClass(/asleep/);

  // carnet ouvert : même le mode Clippy attend
  await gil(page).click();
  await menu(page).getByRole("button", { name: "Mode Clippy" }).click();
  await tent.press("Enter");
  await page.getByRole("button", { name: "Dis-m'en plus" }).click();
  await expect(page.getByRole("dialog", { name: "La tente" })).toBeVisible();
  await page.waitForTimeout(8000);
  await expect(bubble).toBeHidden();
});
