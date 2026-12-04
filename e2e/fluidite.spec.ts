import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { goTo, openMenu } from "./menu";

const tool = (page: Page) => page.getByRole("region", { name: "Outil de l'explorateur" });
const press = (page: Page, name: string | RegExp) =>
  tool(page).getByRole("button", { name }).click();
const back = (page: Page) => page.getByRole("link", { name: "Retour à la journée" });
const ready = (page: Page) =>
  page.locator(".scene[data-ready]").waitFor({ state: "attached", timeout: 30_000 });

async function expectAccessible(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

test("une page s'ouvre devant la journée, qui s'arrête, et on revient au même endroit", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    const counter = window as unknown as { draws: number };
    counter.draws = 0;
    const draw = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      counter.draws++;
      draw.apply(this, args);
    };
  });
  const draws = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
  await page.goto("/");
  await ready(page);
  await press(page, "Commencer la journée");
  // le décor ne doit pas être refait au retour
  await page.locator("canvas").evaluate((canvas) => canvas.setAttribute("data-same", ""));

  const link = page.getByRole("link", { name: "Son équipe" });
  // sur téléphone, le lien est rangé : on revient sur le bouton du menu
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  const origin = (await menu.isVisible()) ? menu : link;
  await openMenu(page);
  await link.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pendant ce temps, l'équipe");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.locator(".day")).toHaveAttribute("inert");
  await expect(page.locator(".day")).toBeHidden();
  const before = await draws();
  expect(before).toBeGreaterThan(0);
  await page.waitForTimeout(1000);
  expect(await draws()).toBe(before);
  await expectAccessible(page);

  await page.goBack();
  await expect(origin).toBeFocused();
  await expect(page.locator(".page")).toHaveCount(0);
  await expect(page.locator("canvas[data-same]")).toBeVisible();
  await expect(tool(page).getByText("Sac prêt, sauf la radio.")).toBeVisible();
  await expect.poll(draws).toBeGreaterThan(before);

  await page.goForward();
  await expect(back(page)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pendant ce temps, l'équipe");
  await back(page).click();
  await expect(origin).toBeFocused();
  await expect(page.locator(".page")).toHaveCount(0);
});

test("pendant qu'on lit une page, le trajet attend", async ({ page }) => {
  await page.goto("/");
  await goTo(page, "Sortie");
  await openMenu(page);
  await page.getByRole("link", { name: "Tiré du réel" }).press("Enter");
  await expect(back(page)).toBeVisible();
  await page.waitForTimeout(9000); // la marche dure 8 s
  await back(page).click();
  await expect(tool(page).getByRole("heading", { name: "En route." })).toBeVisible();
  await expect(tool(page).getByRole("heading", { name: "Rentrez au camp." })).toBeVisible({
    timeout: 15_000,
  });
});

test("pendant le chargement, le croquis est là et le téléphone sert déjà", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => {
    release = done;
  });
  await page.route("**/*.glb", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/");
  await expect(page.getByText("En route vers le camp…")).toBeVisible();
  await press(page, "Commencer la journée");
  await expect(tool(page).getByText("Sac prêt, sauf la radio.")).toBeVisible();
  await expectAccessible(page);
  release();
  await ready(page);
  await expect(page.locator("#loader")).toBeHidden();
});

test("sans décor, le croquis reste et la journée se joue", async ({ page }) => {
  await page.route("**/*.glb", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByText(/Le décor n'a pas pu s'afficher/)).toBeVisible();
  await press(page, "Commencer la journée");
  await expect(tool(page).getByText("Sac prêt, sauf la radio.")).toBeVisible();
  await expectAccessible(page);
});

test("le téléphone garde la même taille toute la journée", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/*.glb", (route) => route.abort()); // le décor ne sert pas ici
  await page.goto("/");
  const size = () =>
    tool(page).evaluate((phone: HTMLElement) => {
      const screen = phone.querySelector(".screen");
      const cut = screen ? screen.scrollWidth - screen.clientWidth : 0;
      return { width: phone.offsetWidth, height: phone.offsetHeight, cut };
    });
  const first = await size();
  expect(first.cut).toBe(0);
  for (const answer of [
    "Commencer la journée",
    /Emporter un panneau solaire/,
    /Envoyer le petit robot/,
    "Passer le test",
    "Arriver",
    /Finir les mesures/,
    "Arriver",
    /Attendre le soir/,
    "Aller à l'ombre",
    "J'y suis",
    "C'est fait",
    "C'est bu",
    "Passer le test",
    /Attendre un jour/,
    /La surveiller/,
    "Bonne nuit",
  ]) {
    await press(page, answer);
    expect(await size(), String(answer)).toEqual(first);
  }
});
