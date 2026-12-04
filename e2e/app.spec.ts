import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { chapter, goTo, hush, openMenu } from "./menu";

const tool = (page: Page) => page.getByRole("region", { name: "Outil de l'explorateur" });
const press = (page: Page, name: string | RegExp) =>
  tool(page).getByRole("button", { name }).click();

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("un double-clic ne répond pas à l'écran suivant", async ({ page }) => {
  await page.goto("/");
  await tool(page).getByRole("button", { name: "Commencer la journée" }).dblclick();
  await page.waitForTimeout(400);
  await expect(tool(page).getByRole("heading", { name: "Sac prêt, sauf la radio." })).toBeVisible();
});

test("recharger la page garde la partie, une graine en ouvre une autre", async ({ page }) => {
  await page.goto("/");
  await press(page, "Commencer la journée");
  await press(page, /L'allumer 2 h par jour/);
  await page.reload();
  await expect(tool(page).getByText("Du sable couvre les panneaux.")).toBeVisible();
  await page.goto("/?graine=7");
  await expect(tool(page).getByRole("heading", { name: "Partez avant 8 h." })).toBeVisible();
});

test("la journée se joue du matin au bilan", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(tool(page).getByRole("heading", { name: "Partez avant 8 h." })).toBeVisible();
  await press(page, "Commencer la journée");
  await press(page, /Emporter un panneau solaire/);
  await press(page, /Envoyer le petit robot/);
  await press(page, "Passer le test");
  await press(page, "Arriver");
  await expect(tool(page).getByRole("heading", { name: "Rentrez au camp." })).toBeVisible();
  await press(page, /Finir les mesures/);
  await press(page, "Arriver");
  await press(page, /Attendre le soir/);
  await press(page, "Carte");
  await expect(tool(page).getByText("Carte ? Non, pas maintenant.")).toBeVisible();
  await press(page, "Aller à l'ombre");
  await press(page, "J'y suis");
  await press(page, "C'est fait");
  await press(page, "C'est bu");
  await press(page, "Passer le test");
  // rester au soleil a eu une conséquence
  await expect(tool(page).getByRole("heading", { name: /vous demain/ })).toBeVisible();
  await press(page, /Attendre un jour/);
  await press(page, /La chasser/);
  await expect(tool(page).getByText(/sous les caisses/)).toBeVisible();
  await press(page, "Bonne nuit");
  await expect(tool(page).getByText("Demain, je me repose au camp.")).toBeVisible();
  await expect(tool(page).getByRole("button", { name: "Vivre le lendemain" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("la marche avance toute seule jusqu'à la balise", async ({ page }) => {
  await page.goto("/");
  await goTo(page, "Sortie");
  await expect(tool(page).getByRole("heading", { name: "En route." })).toBeVisible();
  await expect(tool(page).getByRole("heading", { name: "Rentrez au camp." })).toBeVisible({
    timeout: 15_000,
  });
});

test("aucun chapitre n'a de problème d'accessibilité", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await openMenu(page);
  for (const name of ["Matin", "Sortie", "Après-midi", "Soir", "Nuit", "Jour 38"]) {
    await chapter(page, name).click();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, name).toEqual([]);
    await openMenu(page);
    await expect(chapter(page, name)).toHaveAttribute("aria-pressed", "true");
  }
});

test("Gil parle, en dit plus, et se tait quand on le lui demande", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const gil = page.getByRole("button", { name: "Gil, le corbeau" });
  await expect(gil).toBeVisible({ timeout: 20_000 });
  await goTo(page, "Soir");
  await expect(page.getByText("Ces arbres sont morts il y a des siècles.")).toBeVisible();
  await page.getByRole("button", { name: "Dis-m'en plus" }).click();
  await expect(page.getByText("Une rivière passait ici.")).toBeVisible();
  await hush(page);
  await goTo(page, "Sortie");
  await press(page, "Arriver");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("à la station météo");
  await expect(page.getByText("j'ouvre le bec")).toBeHidden();
});

test("une URL inconnue renvoie l'application", async ({ page }) => {
  await page.goto("/une/page/quelconque");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("le son est coupé, puis s'active et se coupe à la demande", async ({ page }) => {
  await page.addInitScript(() => {
    const opened: AudioContext[] = [];
    Object.assign(window, { opened });
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        opened.push(this);
      }
    };
  });
  const states = () =>
    page.evaluate(() =>
      (window as unknown as { opened: AudioContext[] }).opened.map((c) => c.state),
    );
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Jour 37 sur 121" })).toBeVisible();
  expect(await states()).toEqual([]);
  await openMenu(page);
  await page.getByRole("button", { name: "Activer le son" }).click();
  await expect.poll(states).toEqual(["running"]);
  // sur téléphone, le menu reste ouvert : on voit le bouton changer
  await page.getByRole("button", { name: "Couper le son" }).click();
  await expect.poll(states).toEqual(["closed"]);
});
