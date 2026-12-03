import { type Activity, BODY_ALERT, bodyTemperature } from "../mission/body";
import { lastSafeHour, WALKING_WATTS } from "../mission/climate";

/** Les étapes de la journée, dans l'ordre où elles se jouent. */
export const steps = [
  "dawn",
  "radio",
  "panels",
  "reflex",
  "walk",
  "beacon",
  "back",
  "pump",
  "blurred",
  "shade",
  "wet",
  "drink",
  "evening",
  "decision",
  "snake",
  "sleep",
  "recap",
] as const;
export type Step = (typeof steps)[number];

/** Ce que le visiteur a décidé ou mesuré. Vide tant qu'il n'y est pas passé. */
export interface Choices {
  /** Un panneau pliant en plus dans le sac, ou la radio allumée deux heures par jour. */
  radio?: "panel" | "rationed";
  cleaner?: "me" | "guard";
  /** Rester finir le relevé : il donne le vent de demain sur la route du raid. */
  stayed?: boolean;
  pump?: "now" | "later";
  /** Temps de réaction médian au matin et au soir, en millisecondes. */
  morningReflex?: number;
  eveningReflex?: number;
  /** Temps pour trouver la consigne sur l'écran normal, puis sur l'écran simplifié. */
  normalScreen?: number;
  simpleScreen?: number;
  raid?: "leave" | "postpone";
  snake?: "watch" | "chase";
}

export interface Day extends Choices {
  step: Step;
}

export const newDay: Day = { step: "dawn" };

/** Passe à l'étape suivante en retenant ce qui vient d'être décidé. */
export function advance(day: Day, choices: Choices = {}): Day {
  const next = steps[steps.indexOf(day.step) + 1];
  return next ? { ...day, ...choices, step: next } : newDay;
}

/** Durée de la marche jusqu'à la balise : 1,5 km dans le sable. */
export const WALK_HOURS = 0.6;
const DAWN = 6.35;
const CLEANING_HOURS = 0.5;
const EXTRA_HOURS = 0.5;
const PUMP = 13;
const REPAIR_HOURS = 1;
/** Au-delà, une nuit ne suffit pas à récupérer. */
const PEAK_LIMIT = 38.35;
/** Litres perdus selon qu'on répare la fuite tout de suite ou le soir. */
export const leakLitres = { now: 10, later: 90 };

/** Heure à laquelle il faut partir pour arriver avant la chaleur. */
export const leaveBefore = Math.round((lastSafeHour() - WALK_HOURS) * 2) / 2;

/** Nettoyer les panneaux soi-même retarde le départ ; CH2019 le fait pendant la marche. */
export const departure = (day: Day) => 7 + (day.cleaner === "me" ? CLEANING_HOURS : 0);

function untilBeacon(day: Day, end: number): Activity[] {
  const leave = departure(day);
  const arrival = leave + WALK_HOURS;
  return [
    { from: DAWN, to: leave, watts: day.cleaner === "me" ? 250 : 140, shade: false },
    { from: leave, to: arrival, watts: WALKING_WATTS, shade: false },
    { from: arrival, to: end, watts: 230, shade: false },
  ];
}

/** Moment où le corps atteint le seuil d'alerte, pendant le travail à la balise. */
export function alertHour(day: Day): number {
  const work = untilBeacon(day, 13);
  let hour = departure(day) + WALK_HOURS;
  while (hour < 12 && bodyTemperature(work, hour) < BODY_ALERT) hour += 1 / 12;
  return hour;
}

export const returnHour = (day: Day) => alertHour(day) + (day.stayed ? EXTRA_HOURS : 0);

export function activities(day: Day): Activity[] {
  const back = returnHour(day);
  const camp = back + WALK_HOURS;
  const repaired = PUMP + (day.pump === "now" ? REPAIR_HOURS : 0);
  return [
    ...untilBeacon(day, back),
    { from: back, to: camp, watts: 380, shade: false },
    { from: camp, to: PUMP, watts: 125, shade: true },
    { from: PUMP, to: repaired, watts: 300, shade: false },
    { from: repaired, to: 15, watts: 125, shade: true },
    { from: 15, to: 16, watts: 105, shade: true, cooling: true },
    { from: 16, to: 24, watts: 110, shade: true },
  ];
}

/** Température la plus haute atteinte dans la journée. */
export function bodyPeak(day: Day): number {
  const today = activities(day);
  const efforts = [returnHour(day) + WALK_HOURS, PUMP + REPAIR_HOURS];
  return Math.max(...efforts.map((hour) => bodyTemperature(today, hour)));
}

/** Ce qui arrive le lendemain, d'après les choix de la journée. */
export function tomorrow(day: Day): string {
  if (!day.raid) return "Le jour se lève. Partir ou attendre, rien n'est décidé.";
  if (day.raid === "postpone") {
    return day.stayed
      ? "Un jour à l'ombre. Je partirai reposé, et je sais quand le vent se lève."
      : "Je retourne à la station météo à l'aube, pour finir les mesures. Le voyage attendra.";
  }
  if (day.stayed)
    return "Départ à l'aube, les jambes lourdes. À midi le vent se lève : mon abri est déjà monté.";
  return day.radio === "panel"
    ? "À midi, une tempête de sable me surprend. Cinq heures caché derrière le 4x4, avec une voix à la radio."
    : "À midi, une tempête de sable me surprend. Cinq heures caché derrière le 4x4, radio éteinte. On me cherche.";
}

export function hourOf(day: Day): number {
  switch (day.step) {
    case "dawn":
    case "radio":
    case "panels":
      return DAWN;
    case "reflex":
      return departure(day) - 0.1;
    case "walk":
      return departure(day) + WALK_HOURS;
    case "beacon":
      return alertHour(day);
    case "back":
      return returnHour(day) + WALK_HOURS;
    case "pump":
      return PUMP;
    case "blurred":
    case "shade":
    case "wet":
    case "drink":
      return 15;
    case "evening":
    case "decision":
      return 19.35;
    default:
      return 23;
  }
}

/** Conseil de l'outil pour le raid du lendemain. Le visiteur reste libre. */
export function advice(day: Day): "leave" | "postpone" {
  const slower =
    day.morningReflex !== undefined &&
    day.eveningReflex !== undefined &&
    day.eveningReflex > day.morningReflex * 1.2;
  return bodyPeak(day) > PEAK_LIMIT || slower ? "postpone" : "leave";
}

/** « 6 h 20 », arrondi à cinq minutes. */
export function clock(hour: number): string {
  const minutes = Math.round(hour * 12) * 5;
  const rest = minutes % 60;
  const h = Math.floor(minutes / 60);
  return rest === 0 ? `${h} h` : `${h} h ${String(rest).padStart(2, "0")}`;
}
