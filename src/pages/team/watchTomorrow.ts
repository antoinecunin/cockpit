import {
  at,
  type Day,
  decided,
  hourOf,
  isAway,
  isSheltered,
  knowsWind,
  steps,
  weather,
} from "../../day/day";
import { EVENING, isCampSandy, isTired, signsHour, stormEnd, tarpReady } from "../../day/tomorrow";
import { water } from "../../mission/stock";
import { CUT, duration, type Moment, type Situation } from "./watch";

/** Le jour 38 vu par l'équipe. */

const DEPARTURE = 6.1;
const RADIO_CALL = 19;

const hasCome = (day: Day, step: Day["step"]) => steps.indexOf(day.step) >= steps.indexOf(step);

function away(day: Day): Moment[] {
  const { wind } = weather(day);
  const open = decided(day).radio === "panel";
  /** Radio éteinte, l'équipe ne reçoit rien. */
  const heard = (team: string) => (open ? { team } : {});
  const all: Moment[] = [
    {
      hour: DEPARTURE,
      team: open
        ? "Il part pour 4 jours. Sa radio reste allumée."
        : `Il part pour 4 jours. Il éteint sa radio jusqu'à ${at(RADIO_CALL)}.`,
      there: isTired(day)
        ? "Il marche doucement. Il n'a pas fini de récupérer d'hier."
        : "Il marche devant, le 4x4 le suit.",
    },
  ];
  if (knowsWind(day)) {
    all.push({
      hour: tarpReady(day),
      ...heard("Il s'est arrêté. Il dit que l'abri est monté."),
      there: day.push
        ? "Il a marché une heure de plus. L'abri est monté contre le 4x4."
        : "L'abri est monté contre le 4x4. Il s'allonge dessous.",
    });
  } else {
    all.push({
      hour: signsHour(day),
      ...heard("Il voit un nuage de sable. Il demande si ça vient vers lui. On ne sait pas."),
      there:
        day.tarp === undefined
          ? "Il regarde l'horizon, et il hésite."
          : day.tarp
            ? "Il monte son abri, sans être sûr."
            : "Il s'assoit contre le 4x4 et il attend.",
    });
  }
  if (wind !== undefined) {
    all.push({
      hour: wind,
      ...heard("« Ça y est. » Puis beaucoup de bruit."),
      there: isSheltered(day)
        ? "La tempête. Il est assis sous son abri."
        : "La tempête. Il est contre le 4x4, les yeux fermés.",
      alert: open && !isSheltered(day),
    });
    if (!knowsWind(day)) {
      all.push({
        hour: wind + 2,
        ...(day.call === "now" ? { team: "« Je vais bien. » Il éteint aussitôt." } : {}),
        ...heard("Il ne parle pas. On reste en ligne."),
        there:
          day.call === "now"
            ? "Il a allumé sa radio pour dire deux mots."
            : open
              ? "Il écoute la radio. Le vent couvre presque tout."
              : "Sa radio est éteinte. Il attend que ça passe.",
      });
    }
  }
  all.push({
    hour: stormEnd(day),
    ...heard(wind === undefined ? "Il n'y a pas eu de tempête." : "Il dit que c'est fini."),
    there: wind === undefined ? "La chaleur baisse. Il range ses affaires." : "Le vent tombe.",
  });
  return all;
}

function camp(day: Day): Moment[] {
  const { wind } = weather(day);
  const { stayed, snake } = decided(day);
  const all: Moment[] = [
    {
      hour: 6,
      team: "Il appelle. Il se repose un jour avant de partir.",
      there: day.measured
        ? "Il retourne à la station météo, à la fraîche."
        : day.measured === false
          ? "Il se recouche."
          : "Il est déjà debout.",
    },
  ];
  if (day.measured) {
    all.push({
      hour: 7.1,
      team:
        wind === undefined
          ? "Ses mesures arrivent : pas de vent aujourd'hui."
          : `Ses mesures arrivent : tempête à ${at(wind)}.`,
      there: "Il a fini. Il rentre au camp.",
    });
  }
  if (snake === "chase") {
    all.push({
      hour: 8.25,
      team: "Le petit robot voit la vipère sous les caisses.",
      there:
        day.breakfast === "rations"
          ? "Il mange les biscuits du voyage, loin des caisses."
          : "Il attend qu'elle parte pour manger.",
    });
  }
  if (stayed) {
    all.push({
      hour: 9,
      team:
        wind === undefined
          ? "Rien. C'est bon signe."
          : `Il sait que la tempête est pour ${at(wind)}.`,
      there: day.tidied
        ? wind === undefined
          ? "Il prépare son sac pour demain."
          : "Il couvre les panneaux et attache les caisses."
        : "Il se repose.",
    });
  }
  if (wind !== undefined) {
    all.push({
      hour: wind,
      there: isCampSandy(day)
        ? "La tempête. Il est dans la tente. Les panneaux disparaissent sous le sable."
        : "La tempête. Il est dans la tente. Les panneaux sont couverts.",
    });
  }
  all.push({
    hour: stormEnd(day),
    there: wind === undefined ? "Il ne s'est rien passé." : "Le vent tombe. Rien n'est cassé.",
  });
  return all;
}

export function tomorrowMoments(day: Day): Moment[] {
  const late = isAway(day) && day.call === "evening";
  const all: Moment[] = [
    ...(isAway(day) ? away(day) : camp(day)),
    {
      hour: EVENING,
      team: late
        ? "Il appelle enfin. Il va bien. Tout le monde parle en même temps."
        : "Il appelle. Il va bien.",
      there: isAway(day) ? "Il dort là, contre le 4x4." : "Il mange devant la tente.",
    },
  ];
  return all.filter((moment) => moment.hour <= hourOf(day) + 0.01);
}

export function tomorrowSituation(day: Day): Situation {
  const hour = hourOf(day);
  const { wind } = weather(day);
  const inStorm = wind !== undefined && hour >= wind && !hasCome(day, "calm");
  const open = decided(day).radio === "panel";

  if (day.step === "end") {
    return {
      title: "Il va bien.",
      text: isAway(day)
        ? "Il a appelé du milieu des dunes. Il lui reste 3 jours de marche."
        : `Il a appelé du camp. Il partira demain, avec ${water.litresPerDay} L d'eau en moins.`,
      known: ["Où il dort", "Comment s'est passée sa journée"],
      unknown: ["Le vent de demain"],
      todo: "Le laisser dormir. Dormir aussi.",
    };
  }
  if (!isAway(day)) {
    if (inStorm || hour >= CUT) {
      return {
        title: inStorm ? "La tempête est sur le camp." : "Pas encore de nouvelles.",
        text: `Le réseau est coupé. Dernier appel : ${at(6)}. Le prochain est ce soir.`,
        known: ["Il est au camp", "La tente est solide"],
        unknown: ["S'il est dedans", "Ce que le vent a emporté"].slice(0, inStorm ? 2 : 1),
        todo: `Attendre ${at(EVENING)}. Au camp, il a tout ce qu'il faut.`,
      };
    }
    return {
      title: "Jour de repos.",
      text: `Il a appelé à ${at(6)}. Il ne part pas aujourd'hui.`,
      known: ["Où il est", "La température de son corps"],
      unknown: [
        "S'il se repose vraiment",
        ...(knowsWind(day) ? [] : ["S'il y aura du vent aujourd'hui"]),
      ],
      todo: "Rien. Ne pas l'appeler : il dort peut-être.",
    };
  }
  if (open) {
    return {
      title: inStorm
        ? "Il est dans la tempête."
        : day.step === "signs"
          ? "Il demande si ça vient vers lui."
          : "Il est en route.",
      text: "Sa radio est allumée. On peut lui parler à toute heure.",
      known: [
        "Où il est",
        inStorm
          ? isSheltered(day)
            ? "Il est sous son abri"
            : "Il est contre le 4x4, sans abri"
          : "La température de son corps",
      ],
      unknown: inStorm
        ? ["Combien de temps ça va durer"]
        : knowsWind(day)
          ? ["Jusqu'où il ira aujourd'hui"]
          : ["S'il y aura une tempête"],
      todo: inStorm
        ? "Rester en ligne, même sans rien dire."
        : day.step === "signs"
          ? "Lui dire ce qu'on sait, et ce qu'on ne sait pas."
          : "Rien. Le laisser marcher.",
      alert: inStorm && !isSheltered(day),
    };
  }
  const since = day.call === "now" && wind !== undefined ? wind + 2 : DEPARTURE;
  return {
    title:
      hour - since < 0.5
        ? "Il vient d'éteindre sa radio."
        : `Sans nouvelles depuis ${duration(hour - since)}.`,
    text: `Sa radio est éteinte. Prochain rendez-vous : ${at(RADIO_CALL)}.`,
    known: [
      "La route qu'il a prévue",
      ...(inStorm ? ["Une tempête passe sur cette route"] : []),
      ...(knowsWind(day) && wind !== undefined ? ["Il sait quand s'abriter"] : []),
    ],
    unknown: ["Où il est exactement", "S'il est à l'abri"].slice(
      0,
      day.step === "sunrise" || (knowsWind(day) && !inStorm) ? 1 : 2,
    ),
    todo: inStorm
      ? `Préparer l'hélicoptère. Il ne peut pas voler dans le sable. Attendre ${at(RADIO_CALL)}.`
      : wind !== undefined && hasCome(day, "calm") && !knowsWind(day)
        ? `La tempête est passée. Tenir l'hélicoptère prêt, et attendre ${at(RADIO_CALL)}.`
        : "Attendre. Ce silence est prévu.",
    alert: inStorm && !knowsWind(day),
  };
}
