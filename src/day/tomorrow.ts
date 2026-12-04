import { type Activity, bodyTemperature } from "../mission/body";
import { water } from "../mission/stock";
import { advice, type Day, decided, isAway, knowsWind, leakLitres, weather } from "./day";

/** Le jour 38 en chiffres. Les écrans, Gil, l'équipe et la planche lisent les mêmes. */

const DEPARTURE = 6.1;
const REST_FROM = 9.5;
/** Monter ou démonter l'abri. */
export const TARP_HOURS = 0.5;
const EVENING_WALK = { from: 17, hours: 2 };
/** Le rendez-vous radio du soir. */
export const EVENING = 19.35;
/** L'heure où l'horizon a l'air de changer, même quand rien ne vient. */
const HAZE = 11.5;

/** Il est parti contre l'avis du téléphone : il n'a pas fini de récupérer. */
export const isTired = (day: Day) => advice(day) === "postpone";

const kmPerHour = (day: Day) => (isTired(day) ? 2 : 2.5);
const walkingWatts = (day: Day) => (isTired(day) ? 330 : 300);

export function signsHour(day: Day): number {
  const { wind } = weather(day);
  return wind === undefined ? HAZE : wind - 0.5;
}

/** Vent connu : deux heures avant lui, et jamais en pleine chaleur. */
export const stopHour = (day: Day) => Math.min(REST_FROM, (weather(day).wind ?? 24) - 2);

/** Heure où il pose son sac. */
function haltHour(day: Day): number {
  if (!knowsWind(day)) return Math.min(REST_FROM, signsHour(day));
  return stopHour(day) + (day.push ? 1 : 0);
}

export const tarpReady = (day: Day) =>
  (knowsWind(day) ? haltHour(day) : signsHour(day)) + TARP_HOURS;

/** Température du corps en voyage, à cette heure du jour 38. */
export function trekBody(day: Day, hour: number): number {
  const halt = haltHour(day);
  const ready = tarpReady(day);
  const mounts = knowsWind(day) || day.tarp === true;
  const today: Activity[] = [
    { from: DEPARTURE, to: halt, watts: walkingWatts(day), shade: false },
    { from: halt, to: ready - TARP_HOURS, watts: 115, shade: true },
    { from: ready - TARP_HOURS, to: ready, watts: mounts ? 230 : 115, shade: !mounts },
    { from: ready, to: 24, watts: 110, shade: true },
  ];
  return bodyTemperature(today, hour);
}

export const extraKm = kmPerHour;

/** Distance parcourue. Après une tempête, il dort là où il s'est arrêté. */
export function kilometres(day: Day, hour = EVENING): number {
  const evening = weather(day).wind === undefined && hour >= EVENING ? EVENING_WALK.hours : 0;
  return (Math.min(hour, haltHour(day)) - DEPARTURE + evening) * kmPerHour(day);
}

/** L'eau du camp. Un jour d'attente en consomme, le voyage a déjà la sienne sur le 4x4. */
export const campWater = (day: Day) =>
  water.left - leakLitres[decided(day).pump] - (isAway(day) ? 0 : water.litresPerDay);

/** Le sable a recouvert les panneaux du camp : personne ne les avait protégés. */
export const isCampSandy = (day: Day) =>
  !isAway(day) && weather(day).wind !== undefined && !day.tidied && !day.measured;

export const stormEnd = (day: Day) => {
  const { wind, lasts } = weather(day);
  return (wind ?? EVENING_WALK.from - lasts) + lasts;
};

export function tomorrowHour(day: Day): number {
  const { wind = 12 } = weather(day);
  switch (day.step) {
    case "stop":
      return stopHour(day);
    case "signs":
      return signsHour(day);
    case "reading":
      return 7.1;
    case "crates":
      return 8.25;
    case "tidy":
      return 9;
    case "storm":
      return wind + 0.25;
    case "voice":
      return wind + 2;
    case "calm":
      return stormEnd(day);
    case "end":
      return EVENING;
    default:
      return DEPARTURE;
  }
}
