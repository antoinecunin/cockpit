/** Le vent du jour 38. C'est lui qui change d'une partie à l'autre. */
export interface Weather {
  /** Heure où la tempête se lève. Vide : pas de vent. */
  wind?: number;
  /** Combien d'heures elle dure. */
  lasts: number;
}

const FIRST: Weather = { wind: 12, lasts: 5 };
const winds = [undefined, 10, 13, undefined, 11, 14];

/** Hasard reproductible entre 0 et 1. */
function random(seed: number, turn: number): number {
  let h = Math.imul(seed ^ (turn * 0x9e3779b1), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** La première partie est toujours la même. Une graine donne toujours la même météo. */
export function weatherOf(seed = 0): Weather {
  if (seed === 0) return FIRST;
  const wind = winds[Math.floor(random(seed, 1) * winds.length)];
  const lasts = 3 + Math.floor(random(seed, 2) * 3);
  return wind === undefined ? { lasts } : { wind, lasts };
}

/** La graine donnée dans l'adresse : `?graine=7` rejoue la partie numéro 7. */
export function seedIn(search: string): number {
  const asked = new URLSearchParams(search).get("graine") ?? "";
  return /^\d{1,6}$/.test(asked) ? Number(asked) : 0;
}
