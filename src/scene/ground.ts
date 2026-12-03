import { MathUtils } from "three";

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
