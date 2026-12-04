import { clock } from "../../day/day";
import { type Activity, BODY_ALERT, BODY_REST } from "../../mission/body";
import { airTemperature, WALKING_WATTS, wbgt } from "../../mission/climate";
import { SUNRISE, SUNSET } from "../../mission/sun";

export const PITCH =
  "Le petit capteur que l'explorateur porte sur la poitrine. Quand son corps chauffe trop, il vibre.";

/** Le capteur simulé : ce que vit l'explorateur, et ce que Grelot en mesure. */
export interface Sensor {
  /** Heure simulée, de 0 à 24. */
  hour: number;
  body: number;
  heart: number;
  watts: number;
  alert: boolean;
  online: boolean;
  /** Ce que le visiteur lui fait faire à la place de sa journée, et les minutes qui restent. */
  order?: { kind: OrderKind; left: number };
  history: Point[];
  /** Heures des dépassements forcés par le visiteur. */
  surges: number[];
  messages: Message[];
}

export type OrderKind = "walk" | "shade" | "surge";

export interface Point {
  hour: number;
  body: number;
  watts: number;
}

export interface Message {
  id: number;
  at: number;
  text: string;
  alert: boolean;
  /** Vide tant que le message attend le réseau. */
  sentAt?: number;
}

/** L'alerte s'arrête un peu sous le seuil, sinon elle clignoterait. */
const CALM = BODY_ALERT - 0.1;
const WARM = 37.65;
const SURGE_BODY = 38.7;
const SURGE_HEART = 138;
/** Minutes d'un ordre. Pour le dépassement, il met d'abord quelques minutes à gagner l'ombre. */
const ORDER_MINUTES = 90;
const SURGE_DELAY = 4;
const HISTORY_MINUTES = 5;

const WAKE = 6.35;
const BEDTIME = 22;
const asleep: Activity = { from: 0, to: 24, watts: 95, shade: true };

/** Les périodes de `activities`, dans l'ordre, en toutes lettres. */
const labels: (string | ((activity: Activity) => string))[] = [
  "Il se prépare",
  "Il marche vers la station météo",
  "Il travaille à la station météo",
  "Il rentre au camp",
  "Il se repose à l'ombre",
  // selon qu'il répare la fuite tout de suite ou ce soir
  ({ shade }) => (shade ? "Il se repose à l'ombre" : "Il répare une fuite au soleil"),
  ({ shade }) => (shade ? "Il se repose à l'ombre" : "Il vide le seau sous la fuite"),
  "Il se mouille et boit",
  "Il se repose au camp",
];

export interface Doing {
  activity: Activity;
  label: string;
  walking: boolean;
  asleep: boolean;
}

/** Ce que fait l'explorateur : sa journée, sauf si le visiteur en décide autrement. */
export function doing(
  { hour, order }: Pick<Sensor, "hour" | "order">,
  today: readonly Activity[],
): Doing {
  const still = { walking: false, asleep: false };
  const now = { from: 0, to: 24 };
  if (order?.kind === "walk") {
    const activity = { ...now, watts: WALKING_WATTS, shade: false };
    return { ...still, activity, label: "Il marche avec son sac", walking: true };
  }
  if (order && (order.kind === "shade" || order.left <= ORDER_MINUTES - SURGE_DELAY)) {
    const activity = { ...now, watts: 105, shade: true, cooling: true };
    return {
      ...still,
      activity,
      label: isNight(hour) ? "Il se mouille et boit" : "À l'ombre, il se mouille",
    };
  }
  if (hour < WAKE || hour >= BEDTIME)
    return {
      activity: asleep,
      label: order ? "Grelot le réveille" : "Il dort",
      walking: false,
      asleep: true,
    };
  const index = today.findIndex((a) => hour >= a.from && hour < a.to);
  const activity = today[index] ?? asleep;
  const label = labels[index] ?? "";
  return {
    activity,
    label: typeof label === "string" ? label : label(activity),
    walking: index === 1 || index === 3,
    asleep: false,
  };
}

/** Même calcul que `bodyTemperature`, mais un pas à la fois : le visiteur peut changer la suite. */
export function bodyStep(body: number, hour: number, activity: Activity, hours: number): number {
  const { watts, shade, cooling } = activity;
  const target =
    BODY_REST +
    0.0021 * (watts - 115) +
    0.13 * Math.max(0, wbgt(hour, shade) - 22) -
    (cooling ? 1.1 : 0);
  return body + (Math.max(36.7, target) - body) * (cooling ? 2.2 : 1.1) * hours;
}

/** Rythme vers lequel tend le cœur : l'effort, plus la chaleur du corps à évacuer. */
const heartTarget = (watts: number, body: number) =>
  56 + 0.17 * (watts - 95) + 20 * Math.max(0, body - BODY_REST);

/** Se rapproche de `target` avec un retard de `minutes`. */
const follow = (value: number, target: number, minutes: number, step: number) =>
  value + (target - value) * (1 - Math.exp(-step / minutes));

/** Hasard reproductible entre 0 et 1. */
function random(n: number, seed: number): number {
  let h = Math.imul(n ^ (seed * 0x9e3779b1), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** Bruit doux entre -1 et 1, qui change de direction toutes les `period` minutes. */
function drift(hour: number, period: number, seed: number): number {
  const t = (hour * 60) / period;
  const i = Math.floor(t);
  const x = t - i;
  const from = random(i, seed);
  return (from + (random(i + 1, seed) - from) * x * x * (3 - 2 * x)) * 2 - 1;
}

/** Ce qu'affiche Grelot : les vraies valeurs, plus le bruit de ses capteurs. */
export function reading({ hour, body, heart, watts }: Sensor) {
  return {
    body: body + 0.02 * drift(hour, 9, 1),
    heart: Math.round(heart + 3 * drift(hour, 6, 2) + 1.5 * drift(hour, 2, 3)),
    air: airTemperature(hour) + 0.5 * drift(hour, 14, 4),
    watts: watts * (1 + 0.06 * drift(hour, 7, 5)),
  };
}

export const isNight = (hour: number) => hour < SUNRISE || hour >= SUNSET;

export const degrees = (value: number, digits = 1) =>
  `${value.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })} °C`;

function send(sensor: Sensor, text: string): Sensor {
  const { hour, alert, online, messages } = sensor;
  const message: Message = { id: (messages[0]?.id ?? 0) + 1, at: hour, text, alert };
  if (online) message.sentAt = hour;
  return { ...sensor, messages: [message, ...messages].slice(0, 5) };
}

function record(sensor: Sensor): Sensor {
  const { body, watts } = reading(sensor);
  return { ...sensor, history: [...sensor.history, { hour: sensor.hour, body, watts }] };
}

function step(sensor: Sensor, today: readonly Activity[], minutes: number): Sensor {
  const { activity } = doing(sensor, today);
  const { order, history } = sensor;
  const arriving = order?.kind === "surge" && order.left > ORDER_MINUTES - SURGE_DELAY;
  const hour = sensor.hour + minutes / 60;
  // à minuit, la même journée recommence sur une feuille blanche
  const restart = hour >= 24;
  let next: Sensor = {
    ...sensor,
    hour: restart ? hour - 24 : hour,
    body: arriving ? sensor.body : bodyStep(sensor.body, sensor.hour, activity, minutes / 60),
    heart: follow(sensor.heart, heartTarget(sensor.watts, sensor.body), 3, minutes),
    watts: follow(sensor.watts, activity.watts, 2, minutes),
    history: restart ? [] : history,
    surges: restart ? [] : sensor.surges,
  };
  delete next.order;
  if (order && order.left > minutes) next.order = { ...order, left: order.left - minutes };

  const { body } = reading(next);
  if (!next.alert && Math.round(body * 10) / 10 >= BODY_ALERT)
    next = send({ ...next, alert: true }, `Corps à ${degrees(body)}. Il doit s'arrêter.`);
  else if (next.alert && body < CALM)
    next = send({ ...next, alert: false }, `Corps redescendu à ${degrees(body)}.`);

  const last = next.history.at(-1);
  return !last || (next.hour - last.hour) * 60 >= HISTORY_MINUTES - 1e-6 ? record(next) : next;
}

/** Fait avancer la simulation, par pas d'une minute au plus. */
export function run(sensor: Sensor, today: readonly Activity[], minutes: number): Sensor {
  let next = sensor;
  for (let left = minutes; left > 1e-6; left -= 1) next = step(next, today, Math.min(1, left));
  return next;
}

/** La journée est déjà entamée quand on arrive : la courbe du matin est là. */
export function start(today: readonly Activity[], hour = 9): Sensor {
  const midnight: Sensor = {
    hour: 0,
    body: BODY_REST,
    heart: 56,
    watts: asleep.watts,
    alert: false,
    online: true,
    history: [],
    surges: [],
    messages: [],
  };
  return run(midnight, today, hour * 60);
}

/** Force un dépassement, quel que soit l'état : l'alerte part dans la seconde. */
export function surge(sensor: Sensor): Sensor {
  const hot: Sensor = {
    // le point d'avant, pour que la courbe monte d'un coup
    ...record(sensor),
    body: Math.max(SURGE_BODY, sensor.body),
    heart: Math.max(SURGE_HEART, sensor.heart),
    alert: true,
    order: { kind: "surge", left: ORDER_MINUTES },
    surges: [...sensor.surges, sensor.hour],
  };
  return record(send(hot, `Corps à ${degrees(reading(hot).body)}. Il doit s'arrêter.`));
}

/** Lui fait faire autre chose pendant une heure et demie, ou le rend à sa journée. */
export function toggleOrder(sensor: Sensor, kind: "walk" | "shade"): Sensor {
  const { order, ...rest } = sensor;
  return order?.kind === kind ? rest : { ...rest, order: { kind, left: ORDER_MINUTES } };
}

/** Au retour du réseau, les messages en attente partent. */
export function toggleNetwork(sensor: Sensor): Sensor {
  const online = !sensor.online;
  const messages = online
    ? sensor.messages.map((m) => ({ ...m, sentAt: m.sentAt ?? sensor.hour }))
    : sensor.messages;
  return { ...sensor, online, messages };
}

/** Après un dépassement forcé, le temps ralentit : on voit le corps revenir au calme. */
export const minutesPerSecond = ({ alert, order }: Sensor) =>
  alert && order?.kind === "surge" ? 1 : 5;

/** L'état en toutes lettres. */
export function state(sensor: Sensor): { level: "calm" | "warm" | "hot"; label: string } {
  if (sensor.alert) return { level: "hot", label: "Trop chaud" };
  return sensor.body >= WARM
    ? { level: "warm", label: "Il chauffe" }
    : { level: "calm", label: "Tout va bien" };
}

export const effort = (watts: number) => (watts < 160 ? "Léger" : watts < 320 ? "Moyen" : "Fort");

/** Où en est le message d'alerte. */
export function teamNews({ messages }: Sensor): string {
  const last = messages[0];
  if (!last) return "";
  return last.sentAt === undefined
    ? "Pas de réseau : le message attend."
    : `L'équipe est prévenue depuis ${clock(last.sentAt)}.`;
}
