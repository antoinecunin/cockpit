// Refait les images des cases de la planche à partir du vrai décor 3D, avec des cadrages de BD.
// À relancer quand le décor change. Usage : node scripts/cases.mjs [nom de case…]
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const OUT = new URL("../src/recap/cases/", import.meta.url);
const camp = { place: "camp", dusty: false, leaking: false, guard: "patrol" };

/** Pour chaque case : ce que montre le décor, et d'où on le regarde. */
const shots = {
  "radio-panneau": {
    view: { ...camp, hour: 6.35, dusty: true },
    from: [-3.4, 1.0, 8.6],
    to: [-1.2, 1.55, 4.4],
  },
  "radio-eteinte": {
    view: { ...camp, hour: 6.35, dusty: true },
    from: [5.5, 4.2, 15],
    to: [-1.5, 1.6, 0],
  },
  "panneaux-robot": {
    view: { ...camp, hour: 7, dusty: true, guard: "sweep" },
    from: [6.6, 0.9, 0.2],
    to: [6.3, 0.45, -4],
  },
  "panneaux-moi": {
    view: { ...camp, hour: 7.5 },
    from: [2.9, 1.35, -1.2],
    to: [6, 0.8, -6],
  },
  marche: { view: { ...camp, place: "walk", hour: 7.6 }, wait: 4600 },
  "station-finir": {
    view: { ...camp, place: "beacon", hour: 11.2 },
    from: [31.7, 1.2, -31.2],
    to: [32.7, 1.75, -39],
    ground: true,
  },
  "station-aube": {
    view: { ...camp, place: "beacon", hour: 6.6 },
    from: [31.7, 1.2, -31.2],
    to: [32.7, 1.75, -39],
    ground: true,
  },
  "station-rentrer": { view: { ...camp, place: "back", hour: 11.3 }, wait: 3700 },
  "fuite-reparer": {
    view: { ...camp, place: "leak", hour: 13, leaking: true },
    from: [1.6, 1.1, -2.2],
    to: [-0.9, 1.3, -6],
  },
  "fuite-attendre": {
    view: { ...camp, place: "leak", hour: 13, leaking: true },
    from: [-1.1, 0.5, -4.9],
    to: [-1.95, 0.45, -7.4],
  },
  epuise: {
    view: { ...camp, place: "shade", hour: 15 },
    from: [-0.9, 1.5, -0.6],
    to: [-2.4, 1.25, -4.6],
  },
  "vipere-surveiller": {
    view: { ...camp, place: "night", hour: 23, guard: "snake" },
    from: [-2.2, 0.55, 7.6],
    to: [-4.4, 0.4, 5],
  },
  "vipere-chasser": {
    view: { ...camp, place: "night", hour: 23, guard: "snake" },
    from: [-7.6, 1.3, 7.2],
    to: [-4.2, -0.35, 4.2],
  },
  nuit: {
    view: { ...camp, place: "night", hour: 23 },
    from: [0.75, 1.85, 18.4],
    to: [0.7, 3.9, -6],
  },
  voyage: { view: { ...camp, place: "trek", hour: 9.5 } },
  "voyage-soir": { view: { ...camp, place: "trek", hour: 17, swept: true } },
  horizon: { view: { ...camp, place: "trek", hour: 11.5, wind: 0.4 } },
  abri: { view: { ...camp, place: "shelter", hour: 12.25, wind: 1 } },
  tempete: { view: { ...camp, place: "storm", hour: 12.25, wind: 1 } },
  "camp-repos": {
    view: { ...camp, hour: 9 },
    from: [-2.5, 1.3, 7.5],
    to: [-8.5, 1.9, -5],
  },
  "camp-tempete": { view: { ...camp, place: "night", hour: 12.25, wind: 1 } },
  "camp-soir": {
    view: { ...camp, hour: 19 },
    from: [3.5, 2.6, 13],
    to: [-4, 1.9, -2],
  },
};

const wanted = process.argv.slice(2);
const server = await createServer();
await server.listen();
const browser = await chromium.launch({
  args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 600 },
    deviceScaleFactor: 1.5,
  });
  // une page vide de la même origine : seul le décor est chargé
  await page.route("**/vide", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<body style='margin:0'><canvas style='width:960px;height:600px;display:block'>",
    }),
  );
  for (const [name, shot] of Object.entries(shots)) {
    if (wanted.length > 0 && !wanted.includes(name)) continue;
    await page.goto(`${server.resolvedUrls.local[0]}vide`);
    await page.evaluate(async ({ view, from, to, ground }) => {
      const [{ createScene }, { groundHeight }] = await Promise.all([
        import("/src/scene/createScene.ts"),
        import("/src/scene/ground.ts"),
      ]);
      const onFrame = (_, camera) => {
        if (!from) return;
        // loin du camp, les hauteurs se comptent depuis le sable
        const height = ([x, y, z]) => y + (ground ? groundHeight(x, z) : 0);
        camera.position.set(from[0], height(from), from[2]);
        camera.lookAt(to[0], height(to), to[2]);
        camera.updateMatrixWorld();
      };
      await createScene(document.querySelector("canvas"), { view, onFrame });
    }, shot);
    await page.waitForTimeout(shot.wait ?? 2500);
    const png = (await page.screenshot()).toString("base64");
    const webp = await page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext("2d").drawImage(image, 0, 0);
      return canvas.toDataURL("image/webp", 0.82).split(",")[1];
    }, png);
    await writeFile(new URL(`${name}.webp`, OUT), Buffer.from(webp, "base64"));
    console.log(`${name} : ${Math.round((webp.length * 0.75) / 1024)} Ko`);
  }
} finally {
  await browser.close();
  await server.close();
}
