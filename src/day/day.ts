import { type Activity, BODY_ALERT, bodyTemperature } from "../mission/body";
import { lastSafeHour, WALKING_WATTS } from "../mission/climate";
import { DAY } from "../mission/stock";
import { tomorrowHour } from "./tomorrow";
import { seedIn, weatherOf } from "./weather";

/** Les étapes, dans l'ordre où elles se jouent. Le jour 38 n'en montre que quelques-unes. */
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
  // jour 38, en voyage
  "sunrise",
  "stop",
  "signs",
  // jour 38, resté au camp
  "measures",
  "reading",
  "crates",
  "tidy",
  // des deux côtés
  "storm",
  "voice",
  "calm",
  "end",
] as const;
export type Step = (typeof steps)[number];

/** Les moments de la journée, pour aller de l'un à l'autre. */
export const chapters: { label: string; from: Step }[] = [
  { label: "Matin", from: "dawn" },
  { label: "Sortie", from: "walk" },
  { label: "Après-midi", from: "pump" },
  { label: "Soir", from: "evening" },
  { label: "Nuit", from: "snake" },
  { label: "Jour 38", from: "sunrise" },
];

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
  /** Jour 38 : marcher une heure de plus avant de monter l'abri. */
  push?: boolean;
  /** Monter l'abri sans savoir si la tempête viendra. */
  tarp?: boolean;
  /** Radio économisée : l'allumer pendant la tempête, ou attendre le rendez-vous du soir. */
  call?: "now" | "evening";
  /** Retourner à l'aube finir les mesures. */
  measured?: boolean;
  /** Vipère sous les caisses : attendre, ou manger les vivres du voyage. */
  breakfast?: "wait" | "rations";
  /** Protéger le camp du vent (ou, sans vent, préparer le voyage) plutôt que dormir. */
  tidied?: boolean;
}

export interface Day extends Choices {
  step: Step;
  /** Décide de la météo. Vide pour la première partie. */
  seed?: number;
}

export const newDay: Day = { step: "dawn" };

/** La partie qui s'ouvre avec la page. */
export function firstDay(): Day {
  const seed = seedIn(location.search);
  return seed ? { ...newDay, seed } : newDay;
}

/** Le jour 38 peut se jouer sans le jour 37 : ce qui n'a pas été décidé prend ces valeurs. */
const byDefault = {
  radio: "panel",
  stayed: false,
  pump: "later",
  raid: "leave",
  snake: "watch",
} satisfies Choices;

export const decided = (day: Day) => ({ ...byDefault, ...day });

export const isTomorrow = ({ step }: Day) => steps.indexOf(step) > steps.indexOf("recap");
export const dayNumber = (day: Day) => (isTomorrow(day) ? DAY + 1 : DAY);

export const weather = ({ seed }: Day) => weatherOf(seed);
export const isAway = (day: Day) => decided(day).raid === "leave";
/** Il sait à l'avance si le vent se lève, et quand. */
export const knowsWind = (day: Day) =>
  decided(day).stayed || (!isAway(day) && day.measured === true);
/** En voyage, l'abri est monté quand la tempête arrive. */
export const isSheltered = (day: Day) => isAway(day) && (knowsWind(day) || day.tarp === true);

function happens(step: Step, day: Day): boolean {
  const { stayed, snake } = decided(day);
  const away = isAway(day);
  const wind = weather(day).wind !== undefined;
  switch (step) {
    case "sunrise":
      return away;
    case "stop":
      return away && stayed;
    case "signs":
      return away && !stayed;
    case "measures":
      return !away && !stayed;
    case "reading":
      return !away && !stayed && day.measured === true;
    case "crates":
      return !away && snake === "chase";
    case "tidy":
      return !away && stayed;
    case "storm":
      return wind;
    case "voice":
      return away && !stayed && wind;
    default:
      return true;
  }
}

/** Va à une étape, ou à la première qui a lieu après elle. */
export function goTo(day: Day, step: Step): Day {
  const found = steps.slice(steps.indexOf(step)).find((s) => happens(s, day));
  const there = { ...day, step: found ?? "end" };
  if (isTomorrow(there)) return there;
  // revenu au jour 37 : le lendemain n'a pas encore eu lieu
  const { push, tarp, call, measured, breakfast, tidied, ...today } = there;
  return today;
}

/** Passe à l'étape suivante en retenant ce qui vient d'être décidé. Après la fin, la météo change. */
export function advance(day: Day, choices: Choices = {}): Day {
  const next = steps[steps.indexOf(day.step) + 1];
  return next ? goTo({ ...day, ...choices }, next) : { ...newDay, seed: (day.seed ?? 0) + 1 };
}

/** Durée de la marche jusqu'à la balise : 1,5 km dans le sable. */
export const WALK_HOURS = 0.6;
const DAWN = 6.35;
const CLEANING_HOURS = 0.5;
const EXTRA_HOURS = 0.5;
const PUMP = 13;
const REPAIR_HOURS = 1;
/** La fuite attend, mais il faut sortir vider le seau. */
const BUCKET_HOURS = 0.5;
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
  return [
    ...untilBeacon(day, back),
    { from: back, to: camp, watts: 380, shade: false },
    { from: camp, to: PUMP, watts: 125, shade: true },
    ...(day.pump === "now"
      ? [
          { from: PUMP, to: PUMP + REPAIR_HOURS, watts: 400, shade: false },
          { from: PUMP + REPAIR_HOURS, to: 15, watts: 125, shade: true },
        ]
      : [
          { from: PUMP, to: 15 - BUCKET_HOURS, watts: 125, shade: true },
          { from: 15 - BUCKET_HOURS, to: 15, watts: 250, shade: false },
        ]),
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
    case "snake":
    case "sleep":
    case "recap":
      return 23;
    default:
      return tomorrowHour(day);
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

/** « 6 h 20 » insécable, et « midi » en toutes lettres. */
export const at = (hour: number) => (hour === 12 ? "midi" : clock(hour).replaceAll(" ", "\u00a0"));
