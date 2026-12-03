// Captures de chaque page sur Chromium, Firefox et WebKit, en format ordinateur et mobile,
// pour comparer le rendu d'un coup d'œil.
// Usage (avec `pnpm dev` lancé) : pnpm captures [url] [dossier]
//   ex. : pnpm captures http://localhost:5173 captures
import { chromium, firefox, webkit } from "@playwright/test";

/** Pages à capturer : ajoutez celles de l'application. */
const PAGES = ["/"];

const url = process.argv[2] ?? "http://localhost:5173";
const out = process.argv[3] ?? "captures";
const browsers = { chromium, firefox, webkit };
const formats = {
  ordinateur: { width: 1280, height: 800 },
  mobile: { width: 390, height: 844 },
};

for (const [name, type] of Object.entries(browsers)) {
  const browser = await type.launch();
  for (const [format, viewport] of Object.entries(formats)) {
    const page = await browser.newPage({ viewport });
    for (const path of PAGES) {
      await page.goto(new URL(path, url).href, { waitUntil: "networkidle" });
      const slug = path.replace(/^\/|\/$/g, "").replaceAll("/", "-") || "accueil";
      await page.screenshot({ path: `${out}/${slug}-${format}-${name}.png`, fullPage: true });
    }
    await page.close();
  }
  await browser.close();
}
console.log(
  `Captures enregistrées dans ${out}/ (${PAGES.length} page(s) × 2 formats × 3 navigateurs).`,
);
