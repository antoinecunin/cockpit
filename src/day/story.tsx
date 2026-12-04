import type { ReactNode } from "react";
import {
  clock,
  type Day,
  decided,
  hourOf,
  isAway,
  isSheltered,
  knowsWind,
  type Step,
  weather,
} from "./day";
import { isTired } from "./tomorrow";

/** Une nuance qu'un téléphone n'affiche pas (voir `.extra` dans `app.css`). */
const extra = (words: string) => <span className="extra">{words}</span>;

/** Ce que pense l'explorateur, en haut de l'image. */
export function story(day: Day): { title: string; text: ReactNode } {
  const now = clock(hourOf(day));
  const { stayed, snake } = decided(day);
  const calm = weather(day).wind === undefined;
  const camp = `${now}, au camp`;
  const dunes = `${now}, dans les dunes`;
  const lines: Record<Step, [title: string, text: ReactNode]> = {
    dawn: [
      "Jour 37 sur 121",
      <>
        Je vis seul dans le désert du Namib{extra(", avec ce téléphone et Gil, le corbeau")}.
        Décidez pour moi{extra(" : demain en dépend")}.
      </>,
    ],
    radio: [`Jour 37, ${now}`, "Demain, je pars marcher 4 jours loin du camp."],
    panels: [`Jour 37, ${now}`, "Le vent a soufflé toute la nuit."],
    reflex: [now, <>Avant chaque sortie, je teste mes réflexes.{extra(" Même les bons jours.")}</>],
    walk: [
      "En route",
      <>
        {day.cleaner === "me" ? "Le sable chauffe déjà." : "Le sable est encore frais."}
        {extra(" Le 4x4 me suit tout seul.")}
      </>,
    ],
    beacon: [
      `${now}, à la station météo`,
      `${day.cleaner === "me" ? "Deux heures et demie" : "Trois heures"} que je travaille. Mon capteur vibre.`,
    ],
    back: ["Retour", "Mes traces de ce matin sont toujours là."],
    pump: [`${now}, au camp`, "Je me reposais enfin."],
    blurred: [
      `${now}, au camp`,
      <>
        {extra(
          day.pump === "now"
            ? "Une heure au soleil. "
            : "Je suis sorti vider le seau sous la fuite. ",
        )}
        Je lis trois fois la même ligne sans comprendre.
      </>,
    ],
    shade: [`${now}, au camp`, "Alors l'écran se vide. Une seule consigne."],
    wet: [`${now}, au camp`, "Je n'ai plus à réfléchir."],
    drink: [`${now}, au camp`, "Ça, je sais faire."],
    evening: [
      now,
      <>Le réseau revient.{extra(" Mon équipe préparait l'hélicoptère. Je l'ai rappelée.")}</>,
    ],
    decision: [now, "Le téléphone conseille. C'est moi qui décide."],
    snake: [now, "Le petit robot de garde vient de s'arrêter."],
    sleep: [now, "Je peux dormir."],
    recap: [now, "La journée est finie. Demain, j'en ai encore 84."],
    sunrise: [
      `Jour 38, ${now}`,
      isTired(day) ? (
        "Je pars pour 4 jours. Mes jambes se souviennent d'hier."
      ) : (
        <>Je pars pour 4 jours.{extra(" Le 4x4 porte l'eau, je porte le reste.")}</>
      ),
    ],
    stop: [
      dunes,
      calm ? (
        "Pas un souffle. C'est ce que disaient mes mesures."
      ) : (
        <>Ciel bleu, pas un souffle.{extra(" J'ai du mal à croire mes mesures.")}</>
      ),
    ],
    signs: [dunes, <>{extra("Je me suis levé pour mieux voir. ")}L'horizon est devenu brun.</>],
    measures: [`Jour 38, ${now}`, "Je ne pars pas. Aujourd'hui, repos."],
    reading: [`${now}, à la station météo`, "Je finis en une demi-heure, au frais."],
    crates: [
      stayed ? `Jour 38, ${now}` : camp,
      "La vipère d'hier est sous les caisses. Mon petit déjeuner aussi.",
    ],
    tidy: [
      snake === "chase" ? camp : `Jour 38, ${now}`,
      snake === "chase" ? (
        <>{extra("J'ai fini par manger. ")}Le reste de la journée est à moi.</>
      ) : (
        "Je ne pars pas. Aujourd'hui, repos."
      ),
    ],
    storm: [
      now,
      isAway(day)
        ? isSheltered(day)
          ? "Le ciel a disparu. Sous ma bâche, il fait presque calme."
          : "Le ciel a disparu. J'ai du sable jusque dans les oreilles."
        : "Je suis dans la tente. Dehors, le camp s'efface.",
    ],
    voice: [now, "Deux heures que ça souffle."],
    calm: [
      now,
      calm
        ? knowsWind(day) || isAway(day)
          ? "Le soleil baisse. Il ne s'est rien passé."
          : "Je me suis levé deux fois pour regarder l'horizon. Rien."
        : "Le vent est tombé d'un coup. Plus un bruit.",
    ],
    end: [`Jour 38, ${now}`, "Il en reste 83."],
  };
  const [title, text] = lines[day.step];
  return { title, text };
}
