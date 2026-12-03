import type { ActName } from "../gil/script";
import type { View } from "../scene/createScene";
import { type Day, hourOf, type Step } from "./day";

/** Durée des trajets à l'écran, en secondes. */
export const travel: Partial<Record<Step, number>> = { walk: 8, back: 5 };

const places: Partial<Record<Step, View["place"]>> = {
  walk: "walk",
  beacon: "beacon",
  back: "back",
  blurred: "shade",
  shade: "shade",
  wet: "shade",
  drink: "shade",
  snake: "night",
  sleep: "night",
  recap: "night",
};

export function viewOf(day: Day): View {
  const seconds = travel[day.step];
  return {
    place: places[day.step] ?? "camp",
    hour: hourOf(day),
    ...(seconds === undefined ? {} : { seconds }),
  };
}

/** Ce que fait Gil à cette étape. En chemin, il a mieux à faire. */
export function actOf(day: Day): ActName | undefined {
  const { place } = viewOf(day);
  if (place === "walk" || place === "back") return undefined;
  if (place !== "camp") return place;
  if (day.step === "evening" || day.step === "decision") return "evening";
  if (day.step === "panels" || day.step === "reflex") return day.radio ?? "dawn";
  return "dawn";
}
