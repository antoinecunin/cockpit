import { type DirectionalLight, MathUtils } from "three";
import { SUNRISE, SUNSET } from "../mission/sun";
import { Color } from "./color";
import type { InkUniforms } from "./ink";

const tints = [
  "skyTop",
  "skyLow",
  "lightTint",
  "shadowTint",
  "inkColor",
  "starColor",
] as const satisfies (keyof InkUniforms)[];

interface SkyKey {
  hour: number;
  colors: Record<(typeof tints)[number], Color>;
  night: number;
  heat: number;
}

const key = (hour: number, colors: string, night = 0, heat = 0): SkyKey => {
  const [skyTop, skyLow, lightTint, shadowTint, inkColor, starColor] = colors
    .split(" ")
    .map((c) => new Color(c)) as [Color, Color, Color, Color, Color, Color];
  return {
    hour,
    colors: { skyTop, skyLow, lightTint, shadowTint, inkColor, starColor },
    night,
    heat,
  };
};

const NIGHT = "#15224f #34508c #8c9fd0 #3a4a86 #0c1026 #f4ecd0";
/** Haut du ciel, horizon, lumière, ombre, encre, astre. */
const keys: SkyKey[] = [
  key(0, NIGHT, 1),
  key(5.2, "#22336a #8a6f9a #a39ac8 #57589a #141430 #f4ecd0", 0.7),
  key(6.25, "#7fb3b4 #f8cfa2 #ffe9cc #a08fc4 #231d3d #f26b3a"),
  key(8.5, "#55afb4 #dcebd0 #fff8e8 #8fa6cc #1f1d38 #fff3b8"),
  key(12, "#4aa9b3 #eef0cf #fffdf0 #92a9c4 #1f1d38 #fff3b8", 0, 0.4),
  key(15, "#efb63f #fbe9b0 #fff3c9 #d58a67 #3a1f24 #fffbe0", 0, 1),
  key(17.5, "#e8a552 #fbdca8 #ffe6b4 #b9769a #2f1c32 #fff3c0", 0, 0.5),
  key(19.3, "#39518f #f58d63 #ffc59c #7c5598 #1d1636 #f4502e"),
  key(20.3, "#1f2c62 #a8628a #b99ac4 #544a8c #121230 #f4ecd0", 0.6),
  key(21.5, NIGHT, 1),
  key(24, NIGHT, 1),
];

/** Sous le sable, l'ombre et la lumière se ressemblent. Le jour, puis la nuit. */
const STORM = [
  key(0, "#6b3d1d #d9a058 #e8bc80 #b07c52 #26120d #ffe0a0").colors,
  key(0, "#1c1a2c #5a4a52 #9a8a94 #51465f #0d0a16 #f4ecd0").colors,
] as const;
const mixed = new Color();

/** Règle le ciel, les teintes et la direction de la lumière pour une heure et un vent donnés. */
export function applySky(
  hour: number,
  uniforms: InkUniforms,
  sun: DirectionalLight,
  wind: number,
): void {
  const after = keys.findIndex((k) => k.hour > hour);
  const b = keys.at(after < 1 ? -1 : after);
  const a = keys.at(after < 1 ? -2 : after - 1);
  if (!a || !b) return;
  const t = MathUtils.clamp((hour - a.hour) / (b.hour - a.hour), 0, 1);
  for (const name of tints) uniforms[name].value.copy(a.colors[name]).lerp(b.colors[name], t);
  uniforms.night.value = MathUtils.lerp(a.night, b.night, t);
  uniforms.heatHaze.value = MathUtils.lerp(a.heat, b.heat, t) * (1 - wind);
  const { night, sandLow, sandTop } = uniforms;
  const [day, dark] = STORM;
  sandLow.value.copy(day.skyLow).lerp(dark.skyLow, night.value);
  sandTop.value.copy(day.skyTop).lerp(dark.skyTop, night.value);
  const veil = MathUtils.smoothstep(wind, 0.4, 1);
  for (const name of tints) {
    uniforms[name].value.lerp(mixed.copy(day[name]).lerp(dark[name], night.value), veil);
  }

  const isDay = hour >= SUNRISE && hour <= SUNSET;
  const course = isDay
    ? (hour - SUNRISE) / (SUNSET - SUNRISE)
    : ((hour - SUNSET + 24) % 24) / (24 - SUNSET + SUNRISE);
  const angle = course * Math.PI;
  // l'astre dessiné reste dans le cadre ; la lumière vient d'un peu de côté pour modeler les dunes
  uniforms.starDirection.value.set(
    -Math.cos(angle) * (hour < 12 ? 0.46 : 0.13),
    -0.03 + Math.sin(angle) * (isDay ? 0.95 : 0.5),
    -1 + 0.4 * Math.sin(angle),
  );
  sun.position
    .set(-Math.cos(angle), Math.max(0.36, Math.sin(angle) * (isDay ? 1 : 0.7)), isDay ? 0.16 : 0.1)
    .normalize()
    .multiplyScalar(240);
}
