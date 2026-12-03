import { clock, type Day, hourOf, type Step } from "./day";

/** Ce que pense l'explorateur, en haut de l'image. */
export function story(day: Day): { title: string; text: string } {
  const now = clock(hourOf(day));
  const lines: Record<Step, [title: string, text: string]> = {
    dawn: [`Jour 37, ${now}`, "Le soleil vient de se lever. Gil est déjà debout."],
    radio: [`Jour 37, ${now}`, "Demain, je pars 4 jours."],
    panels: [`Jour 37, ${now}`, "Le vent a soufflé toute la nuit."],
    reflex: [now, "Trois touches avant chaque sortie. Même les bons jours."],
    walk: ["En route", "Le sable est encore frais."],
    beacon: [`${now}, à 1,5 km du camp`, "Le capteur vibre sur ma poitrine."],
    back: ["Retour", "Mes traces de ce matin sont toujours là."],
    blurred: [`${now}, au camp`, "Je lis trois fois la même ligne sans comprendre."],
    shade: [`${now}, au camp`, "Alors l'écran se vide."],
    wet: [`${now}, au camp`, "Je n'ai plus à réfléchir."],
    drink: [`${now}, au camp`, "Ça, je sais faire."],
    evening: [now, "La liaison revient avec la fraîcheur."],
    decision: [now, "Le QG a reçu ma journée. La décision reste la mienne."],
    snake: [now, "Le petit robot s'est arrêté net."],
    sleep: [now, "Je peux dormir."],
    recap: ["Jour 38, bientôt", "Il en restera 84."],
  };
  const [title, text] = lines[day.step];
  return { title, text };
}
