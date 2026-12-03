import { BufferGeometry, Float32BufferAttribute, MathUtils } from "three";

/** Générateur à graine fixe : le décor est le même à chaque visite. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function noise(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const f = x - i;
  const g = y - j;
  const u = f * f * (3 - 2 * f);
  const v = g * g * (3 - 2 * g);
  return MathUtils.lerp(
    MathUtils.lerp(hash(i, j), hash(i + 1, j), u),
    MathUtils.lerp(hash(i, j + 1), hash(i + 1, j + 1), u),
    v,
  );
}

interface Dune {
  x: number;
  z: number;
  height: number;
  width: number;
  angle: number;
  /** Amplitude des ondulations de la crête, en mètres. */
  bend: number;
}

const dunes: Dune[] = [
  { x: 34, z: -112, height: 43, width: 56, angle: 0.28, bend: 15 },
  { x: -96, z: -150, height: 30, width: 52, angle: -0.35, bend: 12 },
  { x: -40, z: -235, height: 38, width: 74, angle: 0.15, bend: 20 },
  { x: 150, z: -170, height: 44, width: 70, angle: -0.3, bend: 16 },
  { x: -190, z: -210, height: 44, width: 70, angle: 0.3, bend: 14 },
  { x: 120, z: -40, height: 13, width: 30, angle: 0.7, bend: 7 },
  { x: -118, z: -45, height: 12, width: 28, angle: -0.6, bend: 6 },
];

/** Hauteur du sol en mètres. Le camp est au centre d'une cuvette d'argile plate. */
export function groundHeight(x: number, z: number): number {
  let top = 0;
  for (const d of dunes) {
    const c = Math.cos(d.angle);
    const s = Math.sin(d.angle);
    const along = -(x - d.x) * s + (z - d.z) * c;
    const across =
      (x - d.x) * c +
      (z - d.z) * s +
      d.bend * Math.sin(along * 0.034 + d.x) +
      d.bend * 0.3 * Math.sin(along * 0.085 + d.z);
    const fromCrest = Math.sqrt(across * across + 2.2) - 1.2;
    // un versant long au vent, un versant court sous le vent
    const reach = d.width * (across < 0 ? 1.45 : 0.8);
    const profile = Math.max(0, 1 - fromCrest / reach) ** 1.15;
    top = Math.max(top, d.height * Math.exp(-((along / (d.width * 1.7)) ** 2)) * profile);
  }
  const r = Math.hypot(x, z * 1.15);
  const ripples = 0.4 * noise(x * 0.07, z * 0.07) * MathUtils.smoothstep(r, 16, 40);
  return top * MathUtils.smoothstep(r, 26, 70) + ripples;
}

/** Lignes de la grille du sol : serrées près du camp et de la balise, larges au loin. */
function gridLines(from: number, to: number, nearFrom: number, nearTo: number): number[] {
  const lines: number[] = [];
  let at = from;
  while (at < to) {
    lines.push(at);
    const away = Math.max(0, nearFrom - at, at - nearTo);
    at += 1.5 + away * 0.028;
  }
  lines.push(to);
  return lines;
}

const gridX = gridLines(-360, 360, -50, 65);
const gridZ = gridLines(-440, 120, -75, 25);

/** Le sol en triangles. */
export function groundGeometry(): BufferGeometry {
  const positions = gridZ.flatMap((z) => gridX.flatMap((x) => [x, groundHeight(x, z), z]));
  const indices: number[] = [];
  const width = gridX.length;
  for (let j = 0; j < gridZ.length - 1; j++) {
    for (let i = 0; i < width - 1; i++) {
      const a = j * width + i;
      indices.push(a, a + width, a + 1, a + width, a + width + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Hauteur du sol tel qu'il est dessiné : des triangles, pas une courbe. */
export function drawnHeight(x: number, z: number): number {
  const i = Math.max(
    1,
    gridX.findIndex((line) => line > x),
  );
  const j = Math.max(
    1,
    gridZ.findIndex((line) => line > z),
  );
  const x0 = gridX[i - 1] ?? 0;
  const x1 = gridX[i] ?? 0;
  const z0 = gridZ[j - 1] ?? 0;
  const z1 = gridZ[j] ?? 0;
  const u = (x - x0) / (x1 - x0);
  const v = (z - z0) / (z1 - z0);
  const right = groundHeight(x1, z0);
  const front = groundHeight(x0, z1);
  if (u + v < 1) {
    const corner = groundHeight(x0, z0);
    return corner + u * (right - corner) + v * (front - corner);
  }
  const corner = groundHeight(x1, z1);
  return corner + (1 - u) * (front - corner) + (1 - v) * (right - corner);
}
