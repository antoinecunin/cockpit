import { clock, type Day, hourOf, type Step } from "./day";

/** Ce que pense l'explorateur, en haut de l'image. */
export function story(day: Day): { title: string; text: string } {
  const now = clock(hourOf(day));
  const lines: Record<Step, [title: string, text: string]> = {
    dawn: [
      "Jour 37 sur 121",
      "Je suis seul dans le désert du Namib. Ce téléphone veille sur moi. Le corbeau, c'est Gil.",
    ],
    radio: [`Jour 37, ${now}`, "Demain, je pars 4 jours."],
    panels: [`Jour 37, ${now}`, "Le vent a soufflé toute la nuit."],
    reflex: [now, "Trois touches avant chaque sortie. Même les bons jours."],
    walk: ["En route", "Le sable est encore frais."],
    beacon: [`${now}, à la balise`, "Trois heures de mesures. Le capteur vibre sur ma poitrine."],
    back: ["Retour", "Mes traces de ce matin sont toujours là."],
    pump: [`${now}, au camp`, "Je venais de m'asseoir."],
    blurred: [
      `${now}, au camp`,
      day.pump === "now"
        ? "Une heure au soleil. Je lis trois fois la même ligne sans comprendre."
        : "47 °C, même à l'ombre. Je lis trois fois la même ligne sans comprendre.",
    ],
    shade: [`${now}, au camp`, "Alors l'écran se vide."],
    wet: [`${now}, au camp`, "Je n'ai plus à réfléchir."],
    drink: [`${now}, au camp`, "Ça, je sais faire."],
    evening: [now, "La liaison revient avec la fraîcheur."],
    decision: [now, "Le QG a reçu ma journée. La décision reste la mienne."],
    snake: [now, "Le petit robot s'est arrêté net."],
    sleep: [now, "Je peux dormir."],
    recap: ["Jour 38", "Il en reste 84."],
  };
  const [title, text] = lines[day.step];
  return { title, text };
}
