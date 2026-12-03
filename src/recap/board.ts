import {
  advice,
  bodyPeak,
  clock,
  type Day,
  departure,
  leakLitres,
  returnHour,
  tomorrow,
  WALK_HOURS,
} from "../day/day";
import { DAY, DURATION, water } from "../mission/stock";

const nb = " ";
const decimal = (n: number, digits: number) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const degrees = (n: number) => `${decimal(n, 1)}${nb}°C`;
const litres = (n: number) => `${decimal(n, 0)}${nb}L`;
const seconds = (ms: number) => `${decimal(ms / 1000, 1)}${nb}s`;
const hourText = (hour: number) => clock(hour).replaceAll(" ", nb);

export type CaseImage =
  | "radio-panneau"
  | "radio-eteinte"
  | "panneaux-robot"
  | "panneaux-moi"
  | "marche"
  | "station-finir"
  | "station-rentrer"
  | "fuite-reparer"
  | "fuite-attendre"
  | "epuise"
  | "vipere-surveiller"
  | "vipere-chasser"
  | "nuit";

/** Une case de la planche. */
export interface Case {
  image: CaseImage;
  hour: string;
  title: string;
  text: string;
  /** Bruit dessiné dans l'image, et sa place (de 0 à 1) pour ne pas cacher ce qui le fait. */
  sound?: { text: string; x: number; y: number };
  /** Un moment qui a compté prend plus de place. */
  wide?: boolean;
}

export interface Figure {
  value: string;
  label: string;
}

export interface Board {
  title: string;
  subtitle: string;
  cases: Case[];
  gil: string;
  next: { title: string; text: string };
  figures: Figure[];
  /** Ce qui est simulé, ce qui est mesuré. */
  note: string;
}

function morning({ radio }: Day): Case {
  const hour = hourText(6.35);
  if (radio === "rationed") {
    return {
      image: "radio-eteinte",
      hour,
      title: "J'éteindrai la radio.",
      text: "Deux heures par jour, pas plus. Le reste du temps, personne.",
    };
  }
  return {
    image: "radio-panneau",
    hour,
    title: radio ? "J'emporte un panneau solaire." : "Le camp se réveille.",
    text: radio
      ? `Un${nb}kilo de plus, et une radio qui marche quatre jours.`
      : "Seul dans le désert. Enfin, avec un corbeau.",
  };
}

function panels(day: Day): Case | undefined {
  if (!day.cleaner) return undefined;
  const hour = hourText(departure(day));
  return day.cleaner === "guard"
    ? {
        image: "panneaux-robot",
        hour,
        title: "Le petit robot fait le ménage.",
        text: "Il brosse les panneaux. Moi, je pars à la fraîche.",
        sound: { text: "Frrt frrt", x: 0.06, y: 0.8 },
      }
    : {
        image: "panneaux-moi",
        hour,
        title: "J'ai brossé les panneaux.",
        text: "Une demi-heure de fraîcheur en moins pour marcher.",
      };
}

function station(day: Day): Case {
  if (day.stayed === undefined) {
    return {
      image: "marche",
      hour: hourText(departure(day) + WALK_HOURS / 2),
      title: "En route vers la station météo.",
      text: "Le 4x4 me suit tout seul.",
    };
  }
  const hour = hourText(returnHour(day));
  return day.stayed
    ? {
        image: "station-finir",
        hour,
        title: "Je finis les mesures.",
        text: "Une demi-heure de plus au soleil. Demain, le vent se lève à midi.",
        wide: true,
      }
    : {
        image: "station-rentrer",
        hour,
        title: "Mon capteur vibre, je rentre.",
        text: "Le vent de demain, je le découvrirai demain.",
      };
}

function leak({ pump }: Day): Case | undefined {
  if (!pump) return undefined;
  const lost = litres(leakLitres[pump]);
  return pump === "now"
    ? {
        image: "fuite-reparer",
        hour: hourText(13),
        title: "Je répare la fuite.",
        text: `Une heure en plein soleil. ${lost} perdus.`,
        sound: { text: "Clang\u00a0!", x: 0.06, y: 0.62 },
        wide: true,
      }
    : {
        image: "fuite-attendre",
        hour: hourText(13),
        title: "La fuite attendra le soir.",
        text: `Je l'écoute couler, à l'ombre. ${lost} perdus.`,
        sound: { text: "Ploc… ploc…", x: 0.1, y: 0.58 },
      };
}

function exhausted({ normalScreen, simpleScreen }: Day): Case {
  return {
    image: "epuise",
    hour: hourText(15),
    title: "Je n'arrive plus à lire.",
    text:
      normalScreen !== undefined && simpleScreen !== undefined
        ? `${seconds(normalScreen)} pour trouver quoi faire. ${seconds(simpleScreen)} quand l'écran s'est vidé.`
        : `Alors l'écran se vide. Une seule consigne${nb}: à l'ombre.`,
  };
}

function night({ snake }: Day): Case {
  const hour = hourText(23);
  if (snake === undefined) {
    return { image: "nuit", hour, title: "Je peux dormir.", text: "Le petit robot fait sa ronde." };
  }
  return snake === "watch"
    ? {
        image: "vipere-surveiller",
        hour,
        title: "Une vipère. On la laisse passer.",
        text: "Le robot la surveille. Elle repart vers la dune.",
        sound: { text: "Ssss…", x: 0.52, y: 0.64 },
        wide: true,
      }
    : {
        image: "vipere-chasser",
        hour,
        title: "Le robot chasse la vipère.",
        text: "Elle est sous les caisses. Demain, je regarderai avant d'y mettre la main.",
        sound: { text: "Bzzz\u00a0!", x: 0.06, y: 0.42 },
      };
}

function titleOf({ stayed, pump }: Day): string {
  if (stayed === undefined || pump === undefined) return "Une journée dans le Namib";
  if (stayed) return pump === "now" ? "En plein soleil" : "Une demi-heure de plus";
  return pump === "now" ? "Une heure au soleil" : "À l'ombre, si possible";
}

function gilOn({ pump }: Day): string {
  if (pump === "now") return "Réparée. Adieu, ma flaque.";
  if (pump === "later") return "Une flaque pour moi tout seul. Merci.";
  return "Vous avez sauté des pages. Moi, j'ai tout vu.";
}

const decided = { leave: " Je pars.", postpone: " J'attends un jour." };

/** La planche de la journée. Un moment sauté n'a pas de case, ou une case neutre. */
export function boardOf(day: Day): Board {
  const figures: Figure[] = [
    { value: degrees(bodyPeak(day)), label: "mon corps, au plus chaud" },
    { value: litres(water.left - leakLitres[day.pump ?? "later"]), label: "d'eau encore au camp" },
  ];
  if (day.morningReflex !== undefined) {
    figures.push({ value: `${day.morningReflex}${nb}ms`, label: "pour réagir, le matin" });
  }
  if (day.eveningReflex !== undefined) {
    figures.push({ value: `${day.eveningReflex}${nb}ms`, label: "pour réagir, le soir" });
  }
  const measured = day.morningReflex ?? day.eveningReflex ?? day.normalScreen;
  return {
    title: titleOf(day),
    subtitle: `Jour ${DAY} sur ${DURATION}, seul dans le désert du Namib`,
    cases: [morning(day), panels(day), station(day), leak(day), exhausted(day), night(day)].filter(
      (c) => c !== undefined,
    ),
    gil: gilOn(day),
    next: {
      title: `Jour ${DAY + 1}.${day.raid ? decided[day.raid] : ""}`,
      text: tomorrow(day),
    },
    figures,
    note:
      measured !== undefined
        ? "La météo et le corps sont simulés. Les temps de réaction sont les vrais."
        : "La météo et le corps sont simulés.",
  };
}

/** Toute la planche en mots, pour qui ne voit pas l'image. */
export function inWords({ title, subtitle, cases, gil, next, figures, note }: Board): string {
  return [
    `Planche de BD : « ${title} ». ${subtitle}.`,
    ...cases.map((c, i) => `Case ${i + 1}, ${c.hour}. ${c.title} ${c.text}`),
    `Gil, le corbeau : « ${gil} »`,
    `${next.title} ${next.text}`,
    ...figures.map((f) => `${f.value} ${f.label}.`),
    note,
  ].join("\n");
}

const others: { if: string; change: (day: Day) => Partial<Day> | undefined }[] = [
  {
    if: "vous aviez évité le soleil toute la journée",
    change: (d) => (d.stayed && d.pump === "now" ? { stayed: false, pump: "later" } : undefined),
  },
  {
    if: "vous étiez rentré dès l'alerte",
    change: (d) => (d.stayed ? { stayed: false } : undefined),
  },
  {
    if: "vous aviez fini les mesures",
    change: (d) => (d.stayed === false ? { stayed: true } : undefined),
  },
  {
    if: "vous aviez attendu le soir pour réparer",
    change: (d) => (d.pump === "now" ? { pump: "later" } : undefined),
  },
  {
    if: "vous aviez réparé la fuite tout de suite",
    change: (d) => (d.pump === "later" ? { pump: "now" } : undefined),
  },
  {
    if: "vous aviez attendu un jour",
    change: (d) => (d.raid === "leave" ? { raid: "postpone" } : undefined),
  },
  {
    if: "vous étiez parti quand même",
    change: (d) => (d.raid === "postpone" ? { raid: "leave" } : undefined),
  },
];

/** Ce que l'autre choix aurait changé, recalculé par la journée elle-même. */
function changes(day: Day, other: Day): string[] {
  const list: string[] = [];
  const spared = leakLitres[day.pump ?? "later"] - leakLitres[other.pump ?? "later"];
  if (spared !== 0) {
    list.push(`vous auriez ${litres(Math.abs(spared))} d'eau en ${spared > 0 ? "plus" : "moins"}`);
  }
  if (advice(other) !== advice(day)) {
    const told = advice(other) === "leave" ? "laissé partir" : "dit d'attendre";
    list.push(`le téléphone vous aurait ${told}`);
  }
  if (tomorrow(other) !== tomorrow(day)) list.push("le lendemain serait tout autre");
  return list;
}

/** Le choix qui aurait le plus changé la journée. */
export function whatIf(day: Day): string {
  let best: { if: string; changes: string[] } | undefined;
  for (const other of others) {
    const change = other.change(day);
    if (!change) continue;
    const found = changes(day, { ...day, ...change });
    if (found.length > (best?.changes.length ?? 0)) best = { if: other.if, changes: found };
  }
  if (!best) return "Vous avez sauté les décisions. Ce sont elles qui changent le lendemain.";
  const last = best.changes.at(-1);
  const first = best.changes.slice(0, -1).join(", ");
  return `Et si ${best.if}${nb}? ${first ? `${first} et ${last}` : last}.`.replace(
    /\? ./,
    (start) => start.toUpperCase(),
  );
}
