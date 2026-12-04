import { water } from "../mission/stock";
import { at, type Day, decided, isAway, isSheltered, isTomorrow, knowsWind, weather } from "./day";
import { isCampSandy, kilometres } from "./tomorrow";

const nb = " ";
const numbers: Record<number, string> = { 3: "Trois", 4: "Quatre", 5: "Cinq" };
const stormLength = (day: Day) => `${numbers[weather(day).lasts]} heures`;

/** Ce qui vient après un bilan. */
export const nextLabel = (day: Day) =>
  isTomorrow(day) ? "Essayer d'autres choix" : "Vivre le lendemain";

/** Le soir du jour 37 : ce qui est prévu, sans raconter la suite. */
export function eve(day: Day): string {
  const { wind } = weather(day);
  if (!isAway(day)) return "Je ne pars pas. Demain, je me repose au camp.";
  if (!knowsWind(day)) return "Je pars à l'aube. Le vent, je le découvrirai en route.";
  return wind === undefined
    ? "Je pars à l'aube. D'après mes mesures, il n'y aura pas de vent."
    : `Je pars à l'aube. La tempête est pour ${at(wind)}, et je le sais.`;
}

function radioIn(day: Day): string {
  if (decided(day).radio === "panel") return "L'équipe m'a tenu compagnie à la radio.";
  return day.call === "now"
    ? "J'ai allumé la radio. Entendre quelqu'un, ça raccourcit."
    : "Ce soir, à la radio, l'équipe a mis un moment avant de parler.";
}

export interface Epilogue {
  title: string;
  text: string;
  /** Ce que le premier jour a coûté, ou évité. */
  lesson: string;
}

/** Comment finit le jour 38. Il s'en sort toujours. */
export function epilogue(day: Day): Epilogue {
  const calm = weather(day).wind === undefined;
  if (!isAway(day)) {
    const cost = `Attendre un jour m'a coûté ${water.litresPerDay}${nb}L d'eau.`;
    if (calm) {
      return {
        title: "J'aurais pu partir.",
        text: day.tidied
          ? "Pas un souffle de la journée. Mon sac est prêt, il m'attend devant la tente."
          : day.measured
            ? "Pas un souffle de la journée. Je suis même retourné le mesurer."
            : "Pas un souffle de la journée. J'ai dormi, mangé, et redormi.",
        lesson: `${cost} En échange, mes jambes sont comme neuves.`,
      };
    }
    return {
      title: "Content d'être resté.",
      text: isCampSandy(day)
        ? "La tempête est passée sur le camp. Moi, j'étais dans la tente. Demain, je balaie."
        : "La tempête est passée sur le camp. Tout était couvert et attaché, moi compris.",
      lesson: `${cost} Partir m'aurait coûté ${stormLength(day).toLowerCase()} de sable.`,
    };
  }
  if (knowsWind(day)) {
    const walked = Math.round(kilometres(day));
    return calm
      ? {
          title: `${walked}${nb}km plus loin.`,
          text: "Pas un souffle. J'ai marché le matin, dormi à l'ombre, et remarché le soir.",
          lesson:
            "Hier, je suis resté au soleil pour mesurer un vent qui n'est pas venu. Au moins, j'ai marché l'esprit tranquille.",
        }
      : {
          title: "À l'abri.",
          text: `${stormLength(day)} de tempête, sous ma bâche. ${
            day.push
              ? "J'y suis arrivé trop chaud, mais avant le vent."
              : "J'ai même réussi à dormir."
          }`,
          lesson:
            "Hier, rester à la station météo m'a coupé les jambes. Aujourd'hui, ça m'a donné l'heure du vent.",
        };
  }
  if (calm) {
    return {
      title: "Fausse alerte.",
      text: day.tarp
        ? "La tempête est passée au loin. J'ai monté un abri pour rien. J'y ai fait une bonne sieste."
        : "La tempête est passée au loin. J'ai bien fait de rester assis. Je ne le sais que ce soir.",
      lesson:
        "Hier, je suis rentré sans finir mes mesures. Cette fois, ça ne m'a rien coûté d'autre qu'une frayeur.",
    };
  }
  return {
    title: isSheltered(day) ? "Juste à temps." : "Du sable partout.",
    text: `${
      isSheltered(day)
        ? "J'ai monté l'abri sans être sûr. Le vent est arrivé quand je finissais."
        : `${stormLength(day)} contre le 4x4, les yeux fermés.`
    } ${radioIn(day)}`,
    lesson:
      decided(day).radio === "panel"
        ? `Hier, j'ai pris un panneau solaire pour la radio. Un${nb}kilo de plus. Je ne le sens plus.`
        : "Hier, je suis rentré sans finir mes mesures. Hier, c'était la bonne idée.",
  };
}
