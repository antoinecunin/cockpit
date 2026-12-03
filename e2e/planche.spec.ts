import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const tool = (page: Page) => page.getByRole("region", { name: "Outil de l'explorateur" });
const press = (page: Page, name: string | RegExp) =>
  tool(page).getByRole("button", { name }).click();

/** Joue la journée, avec ou sans prudence. */
async function play(page: Page, bold: boolean) {
  await press(page, "Commencer la journée");
  await press(page, bold ? /L'allumer 2 h/ : /Emporter un panneau/);
  await press(page, bold ? /Nettoyer moi-même/ : /Envoyer le petit robot/);
  await press(page, "Passer le test");
  await press(page, "Arriver");
  await press(page, bold ? /Finir les mesures/ : /Rentrer/);
  await press(page, "Arriver");
  await press(page, bold ? /Réparer maintenant/ : /Attendre le soir/);
  await press(page, "Aller à l'ombre");
  await press(page, "J'y suis");
  await press(page, "C'est fait");
  await press(page, "C'est bu");
  await press(page, "Passer le test");
  await press(page, bold ? /Attendre un jour/ : /Partir demain/);
  await press(page, bold ? /La chasser/ : /La surveiller/);
  await press(page, "Bonne nuit");
}

/** Le lendemain, après avoir attendu un jour et chassé la vipère. */
async function playRestDay(page: Page) {
  await press(page, "Vivre le lendemain");
  await press(page, /Attendre qu'elle parte/);
  await press(page, /Protéger le camp/);
  await press(page, "Je reste");
  await press(page, "Le ranger");
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("la planche raconte la journée jouée, s'ouvre au clavier et se télécharge", async ({
  page,
}) => {
  await page.goto("/?qr");
  await play(page, true);
  await playRestDay(page);
  await expect(tool(page).getByText(/Et si vous/)).toBeVisible();
  const open = tool(page).getByRole("button", { name: "Voir mes deux jours en BD" });
  await expect(open).toBeEnabled({ timeout: 20_000 });
  await open.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Mes deux jours en BD" });
  const board = dialog.getByRole("img");
  await expect(board).toBeVisible();
  await expect(board).toHaveAttribute(
    "alt",
    /En plein soleil[\s\S]*Je finis les mesures[\s\S]*La tempête passe sur le camp/,
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  const download = page.waitForEvent("download");
  await dialog.getByRole("link", { name: "Télécharger ma planche" }).click();
  const file = await readFile(await (await download).path());
  expect(file.subarray(1, 4).toString()).toBe("PNG");
  expect(file.readUInt32BE(16)).toBeGreaterThan(1000);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await press(page, "Essayer d'autres choix");
  await expect(tool(page).getByRole("heading", { name: "Partez avant 8 h." })).toBeVisible();
});

test("une journée prudente donne une autre planche", async ({ page }) => {
  await page.goto("/");
  await play(page, false);
  await tool(page).getByRole("button", { name: "Voir ma journée en BD" }).click();
  const board = page.getByRole("dialog").getByRole("img");
  await expect(board).toHaveAttribute("alt", /À l'ombre, si possible[\s\S]*La fuite attendra/);
});

test("la planche existe sans le décor 3D, et sans ses images", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply: (target, canvas, args) =>
        args[0] === "2d" ? Reflect.apply(target, canvas, args) : null,
    });
  });
  await page.route("**/*.webp", (route) => route.abort());
  await page.goto("/");
  await play(page, false);
  await tool(page).getByRole("button", { name: "Voir ma journée en BD" }).click();
  await expect(page.getByRole("dialog").getByRole("img")).toBeVisible();
});
