import type { Day } from "../../src/day/day";
import { viewOf } from "../../src/day/view";
import { SUNRISE, SUNSET } from "../../src/mission/sun";
import { WIDTH } from "./ansi";
import { Canvas, LETTER_HEIGHT, write } from "./canvas";

/** Le même camp que sur le site, en quelques pixels : l'heure, le lieu et le vent de la partie. */

/** Couleurs du ciel, de haut en bas, et des dunes : côté soleil, côté ombre, sol. */
interface Light {
  sky: number[];
  dune: [lit: number, shade: number];
  far: number;
  ground: [near: number, line: number];
}
const lights = {
  dawn: { sky: [67, 103, 139, 174, 216, 223], dune: [173, 95], far: 138, ground: [180, 137] },
  day: { sky: [32, 74, 74, 110, 117, 153], dune: [208, 130], far: 173, ground: [223, 180] },
  hot: { sky: [180, 180, 216, 223, 223, 230], dune: [215, 173], far: 180, ground: [230, 222] },
  dusk: { sky: [60, 96, 132, 167, 209, 215], dune: [166, 94], far: 95, ground: [173, 130] },
  night: { sky: [16, 17, 17, 17, 18, 18], dune: [52, 16], far: 17, ground: [52, 16] },
  storm: { sky: [94, 94, 130, 130, 136, 137], dune: [130, 94], far: 130, ground: [137, 130] },
} satisfies Record<string, Light>;

function lightAt(hour: number, wind: number): Light {
  if (wind === 1) return lights.storm;
  if (hour < 7.2) return lights.dawn;
  if (hour < 11.8) return lights.day;
  if (hour < 18) return lights.hot;
  return hour < 21 ? lights.dusk : lights.night;
}

const colors = {
  k: 16, // encre
  w: 231,
  o: 208,
  O: 130,
  g: 245,
  G: 240,
  b: 32,
  y: 220,
  s: 223,
  t: 94,
  r: 160,
};
const tent = [
  "......kk......",
  ".....owOk.....",
  "....oowOOk....",
  "...ooowOOOk...",
  "..oooowOOOOk..",
  ".ooookkkOOOOk.",
  "oooookkkOOOOOk",
];
const tree = [
  "..k...k.k",
  "k..k.k.k.",
  ".k.kk.k..",
  "..kkk....",
  "...kk....",
  "...kk....",
  "...kk...",
];
const car = [
  "..ggggggg...",
  ".gbbgbbgbg..",
  "wwwwwwwwwwww",
  "wwwwwwwwwwwy",
  ".kkk....kkk.",
  "..k......k..",
];
const mast = ["k.k.k", ".kkk.", "..k..", "..k..", ".bkb.", "..k..", "..k..", "..k..", ".kkk."];
const man = [".oo.", ".ss.", "bbbb", "bbbb", ".GG.", ".GG."];
const seated = [".oo..", ".ss..", "bbb..", "bGGGG"];
const tarp = ["..........ooo", "......oooook.", "..oooookk..k.", "oookk......k."];
const panels = ["bbb.bbb.bbb", "bbb.bbb.bbb", ".k...k...k."];
const sandy = ["yyy.ysb.yyy", "byy.yyy.yyb", ".k...k...k."];
/** Gil : noir, avec sa chemise blanche. */
export const crow = ["..kkk..", ".kwkkkk", ".kkkk..", "kwwwk..", "kkwwk..", "kkkk...", "kk.k..."];
const snake = ["..r......", "rrr.yy.y.", "...yy.yy."];

const duneTop = (x: number) => {
  // une grande dune et sa voisine, l'arête un peu courbe
  const big = 4 + Math.abs(x - 55) * (x < 55 ? 0.27 : 0.42) + Math.sin(x / 5) * 0.4;
  const small = 9 + Math.abs(x - 22) * 0.24;
  return Math.min(big, small);
};
const onSmall = (x: number) => 9 + Math.abs(x - 22) * 0.24 < 4 + Math.abs(x - 55) * 0.27;

/** Hasard toujours pareil, entre 0 et 1 : les étoiles, le sable qui vole. */
function speckle(x: number, y: number): number {
  const h = Math.imul(Math.imul(x + 91, 0x85ebca6b) ^ Math.imul(y + 17, 0xc2b2ae35), 0x27d4eb2f);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
}

const HEIGHT = 20;
const GROUND = 16;
/** Ciel en plus, pour écrire le nom de l'application. */
const TITLE = 8;

export function paint(day: Day, name?: string): string[] {
  const top = name ? TITLE : 0;
  const { place, hour, wind = 0, dusty, swept } = viewOf(day);
  const light = lightAt(hour, wind);
  const canvas = new Canvas(WIDTH, HEIGHT + top, top);
  const sunX = 4 + ((hour - SUNRISE) / (SUNSET - SUNRISE)) * (WIDTH - 8);
  const sunY = 12 - 11 * Math.sin(((hour - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI);
  const night = light === lights.night;
  for (let y = -top; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      canvas.set(x, y, light.sky[Math.min(5, Math.floor((y + top) / (2.4 + top / 6)))]);
      const sun = Math.hypot(x - sunX, y - sunY);
      if (!night && wind < 1 && sun < 2.6) canvas.set(x, y, sun < 1.8 ? 230 : 221);
      if (night && speckle(x, y) < 0.02) canvas.set(x, y, 250);
      if (y > 12 - 2.2 * Math.sin(x / 9 + 1) - Math.sin(x / 4)) canvas.set(x, y, light.far);
      if (y >= duneTop(x)) {
        const peak = onSmall(x) ? 22 : 55;
        // l'arête descend en serpentant ; le soleil éclaire un seul côté
        const left = x < peak + Math.sin((y - 3) / 2.3) * 2.5 - (y - 4) * 0.5;
        canvas.set(x, y, light.dune[left === hour < 13 ? 0 : 1]);
      }
      if (y >= GROUND) canvas.set(x, y, light.ground[y === GROUND || (x + y * 7) % 23 < 2 ? 1 : 0]);
      // un nuage de sable barre l'horizon
      if (wind > 0 && wind < 1 && y > 12 - wind * 14 && y < GROUND && (x + y) % 3 < wind * 5)
        canvas.set(x, y, 137);
    }
  }

  const put = (x: number, sprite: readonly string[], sink = 0) =>
    canvas.draw(x, GROUND + 2 - sprite.length + sink, sprite, colors);
  switch (place) {
    case "walk":
      put(20, man);
      put(4, car);
      break;
    case "beacon":
      put(62, mast);
      put(54, man);
      put(34, car);
      put(72, crow);
      break;
    case "trek":
      put(38, man);
      put(20, car);
      put(60, crow);
      break;
    case "shelter":
      put(20, car);
      put(32, tarp);
      put(34, seated);
      break;
    case "storm":
      put(20, car);
      put(33, seated);
      put(40, crow.slice(2));
      break;
    default:
      put(3, tent);
      put(66, tree);
      put(20, dusty ? sandy : panels);
      if (!night) put(place === "shade" ? 13 : 36, place === "shade" ? seated : man, 1);
      if (day.step === "snake") put(38, snake, 1);
      put(54, crow, 1);
  }
  if (wind === 1) {
    for (let y = 0; y < HEIGHT; y++)
      for (let x = 0; x < WIDTH; x++) if (speckle(x >> 2, y) < 0.22) canvas.set(x, y, 137);
  }
  if (swept) for (let x = 0; x < WIDTH; x += 5) canvas.set(x + (x % 3), HEIGHT - 1, 137);
  if (name) write(canvas, 5, -9, name, 231, 2);
  return canvas.lines();
}

/** La consigne en grand, sans rien d'autre. */
export function shout(text: string, color: number): string[] {
  const canvas = new Canvas(WIDTH - 2, LETTER_HEIGHT + 1);
  write(canvas, 2, 1, text, color);
  return canvas.lines();
}
