import { clock, type Day, hourOf, type Step } from "./day";

/** Ce que pense l'explorateur, en haut de l'image. */
export function story(day: Day): { title: string; text: string } {
  const now = clock(hourOf(day));
  const lines: Record<Step, [title: string, text: string]> = {
    dawn: [
      "Jour 37 sur 121",
      "Je vis seul dans le désert du Namib, en Afrique. Ce téléphone veille sur moi. Le corbeau, c'est Gil.",
    ],
    radio: [`Jour 37, ${now}`, "Demain, je pars marcher 4 jours loin du camp."],
    panels: [`Jour 37, ${now}`, "Le vent a soufflé toute la nuit."],
    reflex: [now, "Avant chaque sortie, je teste mes réflexes. Même les bons jours."],
    walk: ["En route", "Le sable est encore frais. Le 4x4 me suit tout seul."],
    beacon: [`${now}, à la station météo`, "Trois heures que je travaille. Mon capteur vibre."],
    back: ["Retour", "Mes traces de ce matin sont toujours là."],
    pump: [`${now}, au camp`, "Je venais de m'asseoir."],
    blurred: [
      `${now}, au camp`,
      day.pump === "now"
        ? "Une heure au soleil. Je lis trois fois la même ligne sans comprendre."
        : "47 °C, même à l'ombre. Je lis trois fois la même ligne sans comprendre.",
    ],
    shade: [`${now}, au camp`, "Alors l'écran se vide. Une seule consigne."],
    wet: [`${now}, au camp`, "Je n'ai plus à réfléchir."],
    drink: [`${now}, au camp`, "Ça, je sais faire."],
    evening: [now, "Il fait moins chaud, et le réseau revient."],
    decision: [now, "Le téléphone conseille. C'est moi qui décide."],
    snake: [now, "Le petit robot de garde vient de s'arrêter."],
    sleep: [now, "Je peux dormir."],
    recap: ["Jour 38", "Il en reste 84."],
  };
  const [title, text] = lines[day.step];
  return { title, text };
}
