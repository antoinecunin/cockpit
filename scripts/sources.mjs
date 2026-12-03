// Refait les images de la page « Vrai ou inventé ? » à partir du décor 3D :
// ce qui existe garde ses couleurs, ce qui est inventé devient un crayonné bleu.
// À relancer quand le décor change. Usage : node scripts/sources.mjs [nom d'image…]
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const OUT = new URL("../src/pages/sources/images/", import.meta.url);
const camp = { place: "camp", hour: 7.4, dusty: false, leaking: false, guard: "patrol" };

const shots = {
  camp: {
    view: camp,
    size: [1920, 640],
    from: [0.5, 1.85, 18.6],
    to: [0.5, 2.9, -6],
    fov: 23,
    // Gil, sur la souche au premier plan
    gil: { perch: [0.25, 0.97, 12.2], width: 0.08 },
  },
  desert: {
    view: { ...camp, hour: 18.2 },
    size: [560, 900],
    from: [9, 1.4, -2],
    to: [10.5, 5.4, -22],
    fov: 40,
  },
  corps: {
    view: { ...camp, place: "shade", hour: 15 },
    size: [560, 900],
    from: [-1.2, 1.5, -0.4],
    to: [-2.35, 1.2, -4.5],
    fov: 36,
  },
  aventure: {
    view: { ...camp, hour: 7.4 },
    size: [560, 560],
    from: [-4.9, 0.8, 7.4],
    to: [-6.4, 1, 0],
    fov: 26,
  },
};

const gil = `data:image/svg+xml;base64,${(
  await readFile(new URL("../src/recap/cases/gil.svg", import.meta.url))
).toString("base64")}`;
const wanted = process.argv.slice(2);
const server = await createServer();
await server.listen();
const browser = await chromium.launch({
  args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"],
});
try {
  for (const [name, shot] of Object.entries(shots)) {
    if (wanted.length > 0 && !wanted.includes(name)) continue;
    const [width, height] = shot.size;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.route("**/vide", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<body style='margin:0'><canvas style='width:${width}px;height:${height}px;display:block'>`,
      }),
    );
    await page.goto(`${server.resolvedUrls.local[0]}vide`);
    const bird = await page.evaluate(async ({ view, from, to, fov, gil }) => {
      const [{ createScene }, { palette, above }, { Color }] = await Promise.all([
        import("/src/scene/createScene.ts"),
        import("/src/scene/world.ts"),
        import("/src/scene/color.ts"),
      ]);
      const handle = await createScene(document.querySelector("canvas"), {
        view,
        onFrame: (_, camera) => {
          camera.position.set(...from);
          camera.lookAt(...to);
          camera.fov = fov;
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld();
        },
      });
      // le sol, les pierres et les arbres existent ; tout le reste est inventé
      const wood = new Color(palette.wood);
      const invented = handle.scene.children.filter((object) => {
        let natural = true;
        object.traverse((part) => {
          if (part.isMesh)
            natural &&= object.isMesh || part.material.userData.flatColor.equals(wood);
        });
        return object.type === "Group" && !natural;
      });
      for (const object of invented) {
        object.traverse((part) => {
          if (!part.isMesh) return;
          part.castShadow = false;
          part.material.userData.flatColor.setScalar(20); // blanc, même sur un habit foncé
        });
      }
      window.redraw = () => handle.show({ ...view });
      window.erase = () => {
        for (const object of invented) object.traverse((part) => part.layers.set(5));
        window.redraw();
      };
      if (!gil) return;
      await new Promise((done) => setTimeout(done, 500));
      const { x, y } = above(...gil.perch).project(handle.camera);
      return { x: (x + 1) / 2, y: (1 - y) / 2, width: gil.width };
    }, shot);
    await page.waitForTimeout(shot.wait ?? 2500);
    // image figée : les deux vues se superposent exactement
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => window.redraw());
    await page.waitForTimeout(600);
    const drawn = (await page.screenshot()).toString("base64");
    await page.evaluate(() => window.erase());
    await page.waitForTimeout(600);
    const empty = (await page.screenshot()).toString("base64");
    const webp = await page.evaluate(
      async ({ drawn, empty, gil, bird }) => {
        const load = async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return image;
        };
        const read = async (data) => {
          const image = await load(`data:image/png;base64,${data}`);
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d");
          context.drawImage(image, 0, 0);
          return { canvas, context, pixels: context.getImageData(0, 0, image.width, image.height) };
        };
        const { canvas, context, pixels } = await read(drawn);
        const { data } = pixels;
        const { data: behind } = (await read(empty)).pixels;
        const paper = [250, 245, 232];
        const pencil = [38, 92, 168];
        for (let i = 0; i < data.length; i += 4) {
          const gap = Math.max(...[0, 1, 2].map((k) => Math.abs(data[i + k] - behind[i + k])));
          const sketch = Math.min(1, gap / 24);
          if (sketch === 0) continue;
          const light = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
          const white = Math.min(1, Math.max(0, (light - 0.2) / 0.45));
          for (let k = 0; k < 3; k++) {
            const traced = pencil[k] + (paper[k] - pencil[k]) * white;
            data[i + k] += (traced - data[i + k]) * sketch;
          }
        }
        context.putImageData(pixels, 0, 0);
        if (bird) {
          const w = canvas.width * bird.width;
          const x = canvas.width * bird.x;
          const y = canvas.height * bird.y - w * 0.8 * 0.91;
          context.drawImage(await load(gil), x - w / 2, y, w, w * 0.8);
        }
        return canvas.toDataURL("image/webp", 0.8).split(",")[1];
      },
      { drawn, empty, gil, bird },
    );
    await writeFile(new URL(`${name}.webp`, OUT), Buffer.from(webp, "base64"));
    console.log(`${name} : ${Math.round((webp.length * 0.75) / 1024)} Ko`);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
