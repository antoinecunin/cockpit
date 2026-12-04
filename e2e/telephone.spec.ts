import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { goTo, openMenu } from "./menu";

const tool = (page: Page) => page.getByRole("region", { name: "Outil de l'explorateur" });
const press = (page: Page, name: string | RegExp) =>
  tool(page).getByRole("button", { name }).click();

/** Du plus petit téléphone courant à l'iPhone, avec et sans les barres de Safari. */
const sizes = [
  { width: 360, height: 640 },
  { width: 390, height: 664 },
  { width: 390, height: 844 },
];

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 664 });
});

/** Rien à faire défiler, et toutes les réponses entières à l'écran. */
async function expectAllVisible(page: Page, where: string) {
  const screen = tool(page).locator(".screen");
  for (const size of sizes) {
    await page.setViewportSize(size);
    const hidden = await screen.evaluate((e) => e.scrollHeight - e.clientHeight);
    expect(hidden, `${where}, ${size.width}x${size.height}`).toBeLessThanOrEqual(0);
    for (const button of await screen.getByRole("button").all())
      await expect(button, where).toBeInViewport({ ratio: 1 });
  }
}

test("à chaque étape, les réponses se voient sans défiler", async ({ page }) => {
  test.setTimeout(90_000);
  await page.route("**/*.glb", (route) => route.abort()); // le décor ne sert pas ici
  await page.goto("/");
  for (const answer of [
    "Commencer la journée",
    /L'allumer 2 h par jour/,
    /Nettoyer moi-même/,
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
    /La chasser/,
    "Bonne nuit",
    "Vivre le lendemain",
    /Attendre qu'elle parte/,
    /Protéger le camp/,
    "Je reste",
  ]) {
    await expectAllVisible(page, `avant ${answer}`);
    await press(page, answer);
  }
  // les écrans que ces choix-là n'ont pas montrés
  for (const day of [
    { step: "decision", stayed: false },
    { step: "sunrise", stayed: true },
    { step: "stop", stayed: true },
    { step: "signs", radio: "rationed" },
    { step: "storm", radio: "rationed" },
    { step: "voice", radio: "rationed" },
    { step: "measures", raid: "postpone" },
    { step: "end", raid: "leave" },
  ]) {
    await page.evaluate((saved) => {
      // la page enregistre sa partie en cours : on la remplace au dernier moment
      addEventListener("pagehide", () => sessionStorage.setItem("journee", saved));
    }, JSON.stringify(day));
    await page.reload();
    await expectAllVisible(page, day.step);
  }
});

test("à 15 h, l'erreur se lit sans défiler", async ({ page }) => {
  await page.goto("/");
  await goTo(page, "Après-midi");
  await press(page, /Attendre le soir/);
  await press(page, "Carte");
  await expect(tool(page).getByText("Carte ? Non, pas maintenant.")).toBeInViewport({ ratio: 1 });
  await expectAllVisible(page, "après une erreur");
});

test("le menu range les chapitres et les pages, et se ferme", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Son capteur" })).toBeHidden();
  await openMenu(page);
  for (const name of ["Son capteur", "Son équipe", "Tiré du réel"])
    await expect(page.getByRole("link", { name })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Jour 38" })).toBeInViewport({ ratio: 1 });
  await expect(tool(page)).toBeHidden();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.keyboard.press("Escape");
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await expect(menu).toBeFocused();
  await expect(tool(page)).toBeVisible();

  await openMenu(page);
  await page.getByRole("link", { name: "Son capteur" }).click();
  await page.getByRole("link", { name: "Retour à la journée" }).click();
  await expect(menu).toBeFocused();
});

test("le sac se déplie, la radio manque", async ({ page }) => {
  await page.goto("/");
  await press(page, "Commencer la journée");
  const bag = tool(page).getByRole("list", { name: "Le sac du voyage" });
  await expect(bag).toBeHidden();
  await press(page, /Le sac du voyage/);
  await expect(bag.getByRole("listitem")).toHaveCount(5);
  await expect(bag.getByRole("listitem").filter({ hasText: "Radio" })).toHaveClass("missing");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
