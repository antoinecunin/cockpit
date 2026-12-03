import { SUNRISE, SUNSET } from "./sun";

/** Journée très chaude du 15 décembre 2019 : 47 °C dans l'air, la valeur donnée par le sujet. */
const COOLEST = 24;
const HOTTEST = 47;
const HOTTEST_HOUR = 15;

/** Température de l'air à l'ombre, en °C. */
export function airTemperature(hour: number): number {
  const range = HOTTEST - COOLEST;
  if (hour < SUNRISE) return COOLEST + range * Math.exp(-(hour + 24 - HOTTEST_HOUR) / 5);
  if (hour <= HOTTEST_HOUR) {
    const morning = (hour - SUNRISE) / (HOTTEST_HOUR - SUNRISE);
    return COOLEST + range * Math.sin((morning * Math.PI) / 2);
  }
  return COOLEST + range * Math.exp(-(hour - HOTTEST_HOUR) / 5);
}

/** Humidité relative, en %. Elle baisse quand l'air chauffe. */
export function humidity(hour: number): number {
  return 34 - 25 * ((airTemperature(hour) - COOLEST) / (HOTTEST - COOLEST));
}

/** Force du soleil, de 0 (nuit) à 1 (midi). */
export function sunshine(hour: number): number {
  if (hour <= SUNRISE || hour >= SUNSET) return 0;
  return Math.sin(((hour - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI) ** 0.6;
}

/** Température humide, en °C (formule de Stull, 2011, valable dès 5 % d'humidité). */
export function wetBulb(air: number, rh: number): number {
  return (
    air * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(air + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * rh ** 1.5 * Math.atan(0.023101 * rh) -
    4.686035
  );
}

/**
 * Indice WBGT : la chaleur que le corps subit vraiment, soleil et humidité compris.
 * Au soleil : 0,7 humide + 0,2 globe + 0,1 air. À l'ombre : 0,7 humide + 0,3 globe.
 */
export function wbgt(hour: number, shade = false): number {
  const air = airTemperature(hour);
  const wet = wetBulb(air, humidity(hour));
  if (shade) return 0.7 * wet + 0.3 * air;
  const globe = air + 16 * sunshine(hour);
  return 0.7 * wet + 0.2 * globe + 0.1 * air;
}

/** WBGT à ne pas dépasser pour une personne acclimatée (NIOSH, 2016). `watts` : effort fourni. */
export function wbgtLimit(watts: number): number {
  return 56.7 - 11.5 * Math.log10(watts);
}

/** Effort d'une marche dans le sable avec un sac, en watts (ordre de grandeur). */
export const WALKING_WATTS = 450;

/** Dernière heure, au quart d'heure, où l'on peut marcher chargé au soleil. */
export function lastSafeHour(watts = WALKING_WATTS): number {
  const limit = wbgtLimit(watts);
  let hour = Math.ceil(SUNRISE * 4) / 4;
  while (hour < HOTTEST_HOUR && wbgt(hour + 0.25) <= limit) hour += 0.25;
  return hour;
}
