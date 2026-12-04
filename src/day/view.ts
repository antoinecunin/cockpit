import type { ActName } from "../gil/script";
import type { View } from "../scene/createScene";
import {
  type Day,
  hourOf,
  isAway,
  isSheltered,
  isTomorrow,
  type Step,
  steps,
  weather,
} from "./day";
import { isCampSandy } from "./tomorrow";

/** Durée des trajets à l'écran, en secondes : cinq pas par plan. */
export const travel = { walk: 8, back: 5.333 };
export const travelOf = (step: Step): number | undefined =>
  step === "walk" || step === "back" ? travel[step] : undefined;

const places: Partial<Record<Step, View["place"]>> = {
  walk: "walk",
  beacon: "beacon",
  back: "back",
  pump: "leak",
  blurred: "shade",
  shade: "shade",
  wet: "shade",
  drink: "shade",
  snake: "night",
  sleep: "night",
  recap: "night",
  reading: "beacon",
};

/** Sable dans l'air. L'horizon se charge aussi quand la tempête passe au loin. */
function windOf(day: Day): number {
  switch (day.step) {
    case "stop":
      return weather(day).wind === undefined ? 0 : 0.1;
    case "signs":
      return 0.4;
    case "storm":
    case "voice":
      return 1;
    default:
      return 0;
  }
}

function placeOf(day: Day): View["place"] {
  const fixed = places[day.step];
  if (fixed || !isTomorrow(day)) return fixed ?? "camp";
  const inStorm = windOf(day) === 1;
  // au camp, il passe la tempête dans la tente
  if (!isAway(day)) return inStorm ? "night" : "camp";
  if (!inStorm) return "trek";
  return isSheltered(day) ? "shelter" : "storm";
}

/** Le sable reste sur les panneaux jusqu'à ce que quelqu'un l'enlève. */
function isDusty(day: Day): boolean {
  const { step, cleaner } = day;
  if (isTomorrow(day)) return steps.indexOf(step) >= steps.indexOf("storm") && isCampSandy(day);
  if (step === "dawn" || step === "radio" || step === "panels") return true;
  return cleaner === "guard" && (step === "reflex" || step === "walk");
}

function guardOf({ step, cleaner }: Day): View["guard"] {
  if (step === "snake") return "snake";
  return cleaner === "guard" && (step === "reflex" || step === "walk") ? "sweep" : "patrol";
}

export function viewOf(day: Day): View {
  return {
    place: placeOf(day),
    hour: hourOf(day),
    dusty: isDusty(day),
    leaking:
      day.step === "pump" || (day.pump === "later" && hourOf(day) === 15 && !isTomorrow(day)),
    guard: guardOf(day),
    wind: windOf(day),
    swept: (day.step === "calm" || day.step === "end") && weather(day).wind !== undefined,
  };
}

/** Ce que fait Gil à cette étape. En chemin, il a mieux à faire. */
export function actOf(day: Day): ActName | undefined {
  const { place } = viewOf(day);
  if (place === "walk" || place === "back") return undefined;
  // pendant la tempête, au camp, il est à l'abri derrière les caisses
  if (day.step === "storm" && !isAway(day)) return undefined;
  if (place !== "camp") return place;
  if (isTomorrow(day) || day.step === "evening" || day.step === "decision") return "evening";
  if (day.step === "panels" || day.step === "reflex") return day.radio ?? "radio";
  return day.step === "dawn" ? "dawn" : "radio";
}
