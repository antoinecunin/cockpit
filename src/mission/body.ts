import { wbgt } from "./climate";

/** Au-dessus, on arrête l'effort (limite courante au travail pour une personne suivie). */
export const BODY_ALERT = 38;
export const BODY_REST = 36.9;

/** Une période de la journée : ce que l'explorateur y fait. */
export interface Activity {
  from: number;
  to: number;
  /** Effort fourni, en watts. Au repos : environ 115. */
  watts: number;
  shade: boolean;
  /** Peau mouillée et air : le corps se refroidit plus vite. */
  cooling?: boolean;
}

const STEP = 1 / 60;

/**
 * Température du corps, simulée minute par minute : l'effort et la chaleur la font monter,
 * la transpiration la ramène vers 36,9 °C. Modèle simplifié, pas un outil médical.
 */
export function bodyTemperature(activities: readonly Activity[], hour: number): number {
  let temperature = BODY_REST;
  const start = activities[0]?.from ?? hour;
  for (let h = start; h < hour; h += STEP) {
    const now = activities.find((a) => h >= a.from && h < a.to);
    const watts = now?.watts ?? 115;
    const heat = wbgt(h, now?.shade ?? true);
    const target =
      BODY_REST + 0.0021 * (watts - 115) + 0.13 * Math.max(0, heat - 22) - (now?.cooling ? 1.1 : 0);
    const speed = now?.cooling ? 2.2 : 1.1;
    temperature += (Math.max(36.7, target) - temperature) * speed * STEP;
  }
  return temperature;
}
