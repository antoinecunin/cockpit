import {
  alertHour,
  bodyPeak,
  clock,
  type Day,
  departure,
  hourOf,
  isAway,
  isTomorrow,
  leakLitres,
  returnHour,
  WALK_HOURS,
} from "../../day/day";
import { BODY_ALERT } from "../../mission/body";
import { solar } from "../../mission/stock";
import { tomorrowMoments, tomorrowSituation } from "./watchTomorrow";

/** Le réseau tombe à midi et revient le soir, avec la fraîcheur. */
export const CUT = 12;
const BACK = 19.35;
const MORNING_CALL = 6.35;
const DISTRESS = 15;

export const LEAD =
  "Elle est à des milliers de kilomètres. Elle ne voit que ce que le téléphone lui envoie.";

/** Quand l'équipe ne reçoit rien. */
export const silence = (day: Day) =>
  isTomorrow(day) && isAway(day) ? "Rien. Radio éteinte." : "Rien. Réseau coupé.";

/** Arrêtée au moment où le message de secours vient de passer. */
export const sampleDay: Day = {
  step: "shade",
  radio: "rationed",
  cleaner: "guard",
  stayed: true,
  pump: "now",
  morningReflex: 290,
};

export const notStarted = (day: Day) => day.step === "dawn";

const oneDigit = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 1 });
const peak = (day: Day) => oneDigit(Math.round(bodyPeak(day) * 10) / 10);

/** Une heure ne se coupe pas en fin de ligne. */
export const at = (hour: number) => clock(hour).replaceAll(" ", " ");

/** « 3 h » ou « 45 min ». */
export function duration(hours: number): string {
  return hours < 1 ? `${Math.round(hours * 60)} min` : at(hours);
}

export interface Moment {
  hour: number;
  /** Ce que l'équipe reçoit. Rien, quand le réseau est coupé. */
  team?: string;
  /** Ce qui se passe sur place, et qu'elle ne voit pas. */
  there: string;
  alert?: boolean;
}

/** La journée des deux côtés, jusqu'à l'heure où en est le visiteur. */
export function moments(day: Day): Moment[] {
  if (isTomorrow(day)) return tomorrowMoments(day);
  const { cleaner, stayed, pump, morningReflex, eveningReflex } = day;
  const all: Moment[] = [
    {
      hour: MORNING_CALL,
      team: "Il appelle. Il va bien. Il ira à la station météo.",
      there: `Le vent a soufflé toute la nuit. Du sable couvre les ${solar.panels} panneaux solaires.`,
    },
    {
      hour: departure(day),
      team: morningReflex
        ? `Il part. Réflexes du matin : ${morningReflex} ms.`
        : "Il part. Pas de test de réflexes ce matin.",
      there:
        cleaner === "me"
          ? "Il a nettoyé les panneaux lui-même. Il est déjà fatigué."
          : "Le petit robot nettoie les panneaux. Lui marche au frais.",
    },
    {
      hour: alertHour(day),
      team: `Alerte : son corps est à ${oneDigit(BODY_ALERT)} °C. L'outil lui dit de rentrer.`,
      there: stayed
        ? "Il reste encore une demi-heure, pour finir ses mesures."
        : "Il range et fait demi-tour. Ses mesures ne sont pas finies.",
      alert: true,
    },
    {
      hour: returnHour(day) + WALK_HOURS,
      team: "Sa position : au camp.",
      there: "Il s'assoit enfin. Il a encore trop chaud.",
    },
    {
      hour: 13,
      there:
        pump === "now"
          ? `Un réservoir fuit. Il répare une heure en plein soleil. ${leakLitres.now} L perdus.`
          : `Un réservoir fuit. Il attend le soir, à l'ombre. ${leakLitres.later} L seront perdus.`,
    },
    {
      hour: DISTRESS,
      team: "Message de secours automatique : « Trop chaud. Au camp. » Rien d'autre.",
      there:
        "Il lit trois fois la même ligne. Puis il suit les consignes : se mettre à l'ombre, se mouiller, boire.",
      alert: true,
    },
    {
      hour: BACK,
      team: `Il rappelle. Son téléphone envoie tout l'après-midi d'un coup : ${peak(day)} °C au plus chaud.`,
      there: eveningReflex
        ? `Il refait le test de réflexes : ${eveningReflex} ms.`
        : "Il dit que ça va. Il n'a pas refait le test de réflexes.",
    },
    {
      hour: 23,
      team: "Le petit robot signale une vipère à 6 m de la tente.",
      there:
        day.snake === "chase"
          ? "Le robot l'a chassée. Elle s'est glissée sous les caisses."
          : day.snake === "watch"
            ? "Le robot l'a surveillée. Elle est repartie vers la dune."
            : "Il est dans la tente. Il n'a pas encore répondu au robot.",
      alert: true,
    },
  ];
  return all.filter((moment) => moment.hour <= hourOf(day) + 0.01);
}

export interface Situation {
  title: string;
  text: string;
  known: string[];
  unknown: string[];
  todo: string;
  alert?: boolean;
}

/** Ce que l'équipe peut dire de lui, à cette heure-ci. */
export function situation(day: Day): Situation {
  if (isTomorrow(day)) return tomorrowSituation(day);
  const hour = hourOf(day);
  const silence = duration(hour - CUT);
  const lastVoice = `Dernier appel : ${at(MORNING_CALL)}. Dernier signe : ${at(returnHour(day) + WALK_HOURS)}, au camp.`;

  if (hour < CUT) {
    const network = `Le réseau passe. Dernier appel : ${at(MORNING_CALL)}. Il sera coupé de ${at(CUT)} à ${at(BACK)}, comme chaque jour de forte chaleur.`;
    const known = ["Où il est", "La température de son corps"];
    if (hour < alertHour(day)) {
      return {
        title: "Tout va bien.",
        text: network,
        known,
        unknown: ["S'il a bien dormi", "Ce qu'il fera si la matinée se passe mal"],
        todo: "Rien. Le laisser travailler, et noter l'heure de retour prévue.",
      };
    }
    const home = hour >= returnHour(day) + WALK_HOURS;
    return {
      title: home ? "Rentré, mais trop chaud." : "Il a trop chaud.",
      text: network,
      known,
      unknown: home
        ? ["S'il va vraiment se reposer", "Ce qui l'attend cet après-midi"]
        : ["S'il écoutera l'outil", "Ce qu'il lui reste à boire sur lui"],
      todo: home
        ? `L'appeler avant ${at(CUT)}. Lui demander de rester à l'ombre.`
        : "L'appeler. Vérifier qu'il rentre.",
      alert: true,
    };
  }
  if (hour < DISTRESS) {
    return {
      title: `Sans nouvelles depuis ${silence}.`,
      text: lastVoice,
      known: ["Il était rentré au camp", "Il avait déjà eu trop chaud ce matin"],
      unknown: [
        "S'il se repose ou s'il travaille",
        "La température de son corps",
        "Qu'un réservoir fuit",
      ],
      todo: `Attendre. Cette coupure est prévue. Sans appel à ${at(BACK)}, on lance les secours.`,
    };
  }
  if (hour < BACK) {
    return {
      title: "Il a besoin d'aide.",
      text: `${lastVoice} Puis un message de secours, à ${at(DISTRESS)}. Il passe par satellite, dans un seul sens : on ne peut pas répondre.`,
      known: [
        "Il est au camp",
        "Son corps est trop chaud",
        "L'outil lui donne une consigne à la fois",
      ],
      unknown: ["S'il est à l'ombre", "S'il a bu", "S'il est conscient"],
      todo: "Prévenir l'hélicoptère maintenant. On l'annulera s'il rappelle.",
      alert: true,
    };
  }
  if (hour < 23) {
    return {
      title: "Il a rappelé.",
      text: `Le réseau est revenu à ${at(BACK)}, après ${duration(BACK - CUT)} de coupure.`,
      known: [
        `Son corps est monté à ${peak(day)} °C`,
        day.eveningReflex
          ? `Ses réflexes ce soir : ${day.eveningReflex} ms`
          : "Il n'a pas refait le test",
        "Un réservoir a fui",
      ],
      unknown: [
        "S'il dit tout",
        day.stayed ? "S'il tiendra compte du vent de demain" : "Le vent qu'il fera demain",
      ],
      todo: "Annuler l'hélicoptère. L'écouter. Donner un avis pour demain. La décision reste la sienne.",
    };
  }
  if (day.snake === undefined) {
    return {
      title: "Une vipère près de la tente.",
      text: `Dernier appel : ${at(BACK)}. Le réseau passe toute la nuit.`,
      known: ["Il est dans sa tente", "La vipère est à 6 m"],
      unknown: ["Ce qu'il va demander au robot"],
      todo: "Le laisser répondre au robot. Appeler seulement s'il ne répond pas.",
      alert: true,
    };
  }
  return {
    title: "Il dort.",
    text: `Dernier appel : ${at(BACK)}. Le réseau passe toute la nuit.`,
    known: ["Il est dans sa tente", "Le petit robot monte la garde"],
    unknown:
      day.snake === "chase"
        ? ["Où est passée la vipère", "Comment il se sentira au réveil"]
        : ["Comment il se sentira au réveil"],
    todo: "Ne pas le réveiller. Le robot préviendra si la vipère approche.",
  };
}
