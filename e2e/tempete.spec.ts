import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import type { createScene, View } from "../src/scene/createScene";

const calm = { place: "camp", hour: 8, dusty: false, leaking: false, guard: "patrol" } as const;

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".scene[data-ready]").waitFor({ state: "attached", timeout: 30_000 });
});

/** Affiche un lieu par-dessus la page, avec le décor déjà téléchargé. Renvoie les objets visibles. */
async function show(page: Page, view: View) {
  const names = await page.evaluate(async (shown) => {
    const url = performance
      .getEntriesByType("resource")
      .map(({ name }) => name)
      .find((name) => /createScene-.*\.js$/.test(name));
    const module: { createScene: typeof createScene } = await import(url ?? "");
    document.querySelector("#essai")?.remove();
    const canvas = document.createElement("canvas");
    canvas.id = "essai";
    canvas.style.cssText = "position:fixed;inset:0;z-index:99;width:480px;height:300px";
    document.body.append(canvas);
    const { scene } = await module.createScene(canvas, { view: shown });
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return scene.children.filter((o) => o.visible && o.name).map((o) => o.name);
  }, view);
  // teinte moyenne du ciel, en haut de l'image
  const png = (await page.locator("#essai").screenshot()).toString("base64");
  const sky = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    context?.drawImage(image, 0, 0, image.width, 40, 0, 0, 1, 1);
    const [red = 0, , blue = 0] = context?.getImageData(0, 0, 1, 1).data ?? [];
    return { red, blue };
  }, png);
  return { names, sky };
}

test("en voyage, le camp ne se voit plus", async ({ page }) => {
  const camp = await show(page, calm);
  expect(camp.names).toEqual(expect.arrayContaining(["tent", "truck", "guard"]));
  expect(camp.sky.blue).toBeGreaterThan(camp.sky.red);

  const trek = await show(page, { ...calm, place: "trek" });
  expect(trek.names).toContain("truck");
  for (const name of ["tent", "guard", "panels", "tank"]) expect(trek.names).not.toContain(name);
  expect(trek.sky.blue).toBeGreaterThan(trek.sky.red);
});

test("dans la tempête, le ciel est couvert de sable, au camp comme en voyage", async ({ page }) => {
  for (const place of ["storm", "shelter", "camp"] as const) {
    const { names, sky } = await show(page, { ...calm, place, wind: 1 });
    expect(names).toContain("truck");
    expect(names.includes("shelter")).toBe(place === "shelter");
    expect(sky.red).toBeGreaterThan(sky.blue + 40);
  }
});

test("la page reste accessible", async ({ page }) => {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
