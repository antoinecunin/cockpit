import {
  advice,
  at,
  clock,
  type Day,
  decided,
  departure,
  hourOf,
  isAway,
  isSheltered,
  isTomorrow,
  knowsWind,
  leakLitres,
  leaveBefore,
  type Step,
  weather,
} from "../day/day";
import { tarpReady, trekBody } from "../day/tomorrow";
import { airTemperature } from "../mission/climate";
import { DAYS_LEFT, raid, water } from "../mission/stock";
import { isExhausted } from "./prefs";
import type { Line } from "./script";

/** Une phrase, et les choix du visiteur qui la font venir. */
interface Phrase extends Line {
  when?: (day: Day) => boolean;
}

const trees: Line = {
  text: "Ces arbres sont morts il y a des siècles. Même pour pourrir, il fait trop sec.",
  more: "Une rivière passait ici. Les dunes lui ont barré la route.",
};
const viper: Line = {
  text: "Parfois, le sable a deux yeux. C'est une vipère.",
  more: "Elle attend qu'un lézard passe. Elle a tout son temps.",
};
const beetle: Line = {
  text: "Un scarabée d'ici boit le brouillard en faisant le poirier. J'ai essayé.",
  more: "Les gouttes se posent sur son dos et lui roulent dans la bouche. Moi, j'ai des plumes.",
};
const heat: Line = {
  text: "Moi, j'ouvre le bec pour me refroidir. Lui, il n'a que sa gourde.",
  more: "On a testé des corbeaux comme moi jusqu'à 52 °C. Ils n'ont pas demandé à y retourner.",
};

const isCalm = (day: Day) => weather(day).wind === undefined;

/** Ce qu'il dit de lui-même en arrivant sur une étape. */
const remarks: Partial<Record<Step, Phrase[]>> = {
  dawn: [
    { text: "Trente-sept jours qu'il parle à son téléphone. Et c'est moi le bavard." },
    { text: "Il a rangé tout le camp. Il n'attend pourtant personne." },
    { text: "Le soleil et lui se lèvent ensemble. Le soleil a meilleure mine." },
  ],
  radio: [
    { text: "Une radio à plat, en plein soleil. Il fallait le faire." },
    { text: "Quatre jours à pied. Je peux aussi aller voir et revenir." },
    { text: "Deux jours de batterie, quatre jours de marche. Quelqu'un a mal compté." },
  ],
  panels: [
    {
      when: (d) => d.radio === "panel",
      text: "Un kilo de plus sur le dos. Moi, je voyage à vide.",
    },
    {
      when: (d) => d.radio === "panel",
      text: "Un panneau solaire sur le sac. Au moins, son dos sera à l'ombre.",
    },
    {
      when: (d) => d.radio === "rationed",
      text: "Deux heures de radio par jour. Il suffira d'avoir ses ennuis à l'heure.",
    },
    {
      when: (d) => d.radio === "rationed",
      text: "Vingt-deux heures de silence par jour. Il va falloir que je fasse la conversation.",
    },
    { text: "Du sable sur les panneaux. Dans un désert. Personne ne l'a vu venir." },
    { text: "Tout n'est pas du sable, sur ces panneaux. Je me pose souvent là." },
  ],
  reflex: [
    {
      when: (d) => d.cleaner === "guard",
      text: "Le petit robot balaie sans se plaindre. Moi, je trouve ça louche.",
    },
    {
      when: (d) => d.cleaner === "me",
      text: "Une demi-heure de balai, pendant que le robot se promenait.",
    },
    { text: "Toucher un bouton jaune. Moi, quand je suis lent, je ne mange pas." },
    { text: "Trois essais. Les lézards ne m'en laissent qu'un." },
  ],
  beacon: [
    heat,
    { text: "Toute une matinée pour mesurer le vent. Moi, je lève une plume." },
    {
      when: (d) => d.cleaner === "guard",
      text: "Au camp, les panneaux sont propres. Ici, il n'y a que ce rocher, et il est pris.",
    },
  ],
  pump: [
    {
      when: (d) => d.stayed === true,
      text: "Les mesures sont finies. Le robinet aussi.",
    },
    {
      when: (d) => d.stayed === false,
      text: "Rentré plus tôt que prévu. Juste à temps pour la fuite.",
    },
    { text: "Une flaque, ici ? Surtout, ne réparez rien." },
    { text: "Je l'ai vue le premier. Je n'ai prévenu personne, j'avais soif." },
  ],
  evening: [
    {
      when: (d) => d.pump === "now",
      text: "Le robinet est réparé. C'était ma baignoire.",
    },
    {
      when: (d) => d.pump === "later",
      text: `${leakLitres.later} litres dans le sable. J'ai fait ce que j'ai pu avec mon bec.`,
    },
    trees,
    { text: "Il fait moins chaud. On va pouvoir se plaindre d'autre chose." },
  ],
  decision: [
    {
      when: ({ morningReflex: m, eveningReflex: e }) => m !== undefined && e !== undefined && e > m,
      text: "Plus lent que ce matin. Moi aussi, mais personne ne me chronomètre.",
    },
    {
      when: ({ morningReflex: m, eveningReflex: e }) => m !== undefined && e !== undefined && e < m,
      text: "Plus rapide ce soir que ce matin. Il n'est pas du matin.",
    },
    {
      when: (d) => d.stayed === true && !isCalm(d),
      text: "Du vent demain. Il a passé la matinée au soleil pour l'apprendre.",
    },
    {
      when: (d) => d.stayed === true && isCalm(d),
      text: "Pas de vent demain. Il a passé la matinée au soleil pour mesurer rien du tout.",
    },
    {
      when: (d) => d.stayed === false,
      text: "Le vent de demain ? Moi, je le saurai en décollant.",
    },
    { text: "Le téléphone conseille, lui décide. Moi, je suis là pour l'ambiance." },
  ],
  sleep: [
    {
      when: (d) => d.snake === "chase",
      text: "Sous les caisses. C'est là que je me pose, d'habitude.",
    },
  ],
  recap: [
    { when: isAway, text: "Quatre jours de marche. Je n'ai pas encore dit oui." },
    { when: (d) => !isAway(d), text: "Demain, il se repose. Il va falloir que je l'aide." },
  ],
  sunrise: [
    { text: "Le 4x4 porte quarante litres d'eau. Moi, j'ai bu avant de partir." },
    { text: "Quatre jours à pied. Je pars devant, je vous raconterai." },
  ],
  stop: [
    {
      when: isCalm,
      text: "Pas une plume qui bouge. Hier, il a eu très chaud pour apprendre ça.",
    },
    {
      when: (d) => !isCalm(d),
      text: "Il fait beau, et il s'arrête. D'habitude, il fait l'inverse.",
    },
  ],
  // la tempête vient peut-être : un vrai indice, pas de moquerie
  signs: [{ text: "Moi non plus, je ne suis pas sûr. Mais je me suis posé." }],
  measures: [{ text: "Jour de repos. Il est debout avant le soleil." }],
  reading: [
    { text: "Une matinée hier, une demi-heure ce matin. Tout ça pour demander l'heure au vent." },
  ],
  crates: [{ text: "Elle a pris ma caisse. Je ne vais pas discuter." }],
  tidy: [
    { when: isCalm, text: "Rien à faire de la journée. Il cherche déjà quoi." },
    { when: (d) => !isCalm(d), text: "Il sait quand ça souffle. Moi, je sais où me cacher." },
  ],
  calm: [
    { when: isCalm, text: "Une journée sans histoire. J'en inventerai une." },
    { when: (d) => !isCalm(d), text: "J'ai du sable jusque dans le bec." },
  ],
  end: [
    {
      when: (d) => isAway(d) && !isCalm(d) && !isSheltered(d),
      text: "Il était contre le 4x4. Je suis resté à côté.",
    },
    {
      when: (d) => isAway(d) && !isCalm(d) && isSheltered(d),
      text: "Il m'a laissé un coin de bâche. On n'en parlera à personne.",
    },
    {
      when: (d) => !isAway(d) && !isCalm(d) && d.snake === "chase",
      text: "La vipère et moi, on a partagé les caisses. On ne s'est pas parlé.",
    },
    {
      when: (d) => !isAway(d),
      text: "Une journée entière à ne rien faire. Il y est presque arrivé.",
    },
    { when: (d) => isAway(d) && isCalm(d), text: "J'ai tout fait en volant. Il n'a rien dit." },
  ],
};

/** Ce qu'il raconte quand on lui parle, ou de lui-même s'il est bavard. */
const stories: Phrase[] = [
  {
    when: (d) => d.cleaner === "me",
    text: "Il a nettoyé les panneaux lui-même. Je suis repassé derrière.",
  },
  {
    when: (d) => d.cleaner === "guard",
    text: "Le petit robot a la brosse, le moteur et la lumière. Il n'a pas les ailes.",
  },
  {
    when: (d) => d.radio === "rationed",
    text: "Deux heures de radio par jour. Moi, on m'entend quand je veux.",
  },
  {
    when: (d) => d.radio === "panel",
    text: "S'il marche avec un panneau sur le dos, je sais où me poser.",
  },
  trees,
  beetle,
  viper,
  { text: "Gil, c'est lui qui a trouvé. On était deux à voter, il a gagné." },
  { text: "Je suis un corbeau pie. La chemise blanche, c'est de naissance." },
  { text: "Le soir, il me raconte sa journée. Je dis « kraa ». Il prend ça pour un oui." },
  { text: "Le 4x4 le suit partout. Moi aussi, mais moi, j'ai le choix." },
  heat,
];
const nightStories: Phrase[] = [
  {
    when: (d) => d.snake === "chase" && d.step !== "snake",
    text: "Elle est sous les caisses. Regardez avant d'y mettre la main.",
  },
  {
    when: (d) => d.snake === "watch" && d.step !== "snake",
    text: "Elle est repartie vers la dune. Elle avait mieux à faire.",
  },
  { text: "La nuit, voyez ça avec le robot." },
  { text: "La tête sous l'aile, c'est pour ne pas entendre les questions." },
];
/** Loin du camp, il ne parle pas de ce qu'on n'y voit pas. */
const tripStories: Phrase[] = [
  { text: "Ici, je ne connais personne. Au camp non plus." },
  beetle,
  viper,
  { text: "Le 4x4 le suit partout. Moi aussi, mais moi, j'ai le choix." },
];
const stormStories: Phrase[] = [
  { text: "Je suis là. Tête baissée, comme lui." },
  { text: "Le vent finit toujours par se fatiguer." },
];
/** L'explorateur est épuisé : des mots courts, et pas de blague. */
const exhaustedStories: Phrase[] = [
  { text: "Il reste de la place à l'ombre." },
  { text: "Rien ne presse. Je reste là." },
  { text: "Je surveille le camp." },
];

const suited = (phrases: Phrase[], day: Day): Line[] => {
  const fits = phrases.filter((p) => !p.when || p.when(day));
  // ce qui rappelle un choix du visiteur passe d'abord
  return [...fits.filter((p) => p.when), ...fits.filter((p) => !p.when)];
};

export const remarksFor = (day: Day) => suited(remarks[day.step] ?? [], day);

export function storiesFor(day: Day): Line[] {
  if (day.step === "storm" || day.step === "voice") return suited(stormStories, day);
  if (isExhausted(day.step)) return suited(exhaustedStories, day);
  if (isTomorrow(day) && isAway(day)) return suited(tripStories, day);
  const night = day.step === "snake" || day.step === "sleep" || day.step === "recap";
  return suited(night ? nightStories : stories, day);
}

/** Choisit une phrase pas encore dite. Quand elles y sont toutes passées, il recommence. */
export function createPicker(): (lines: Line[]) => Line | undefined {
  const said = new Set<string>();
  return (lines) => {
    if (lines.every((l) => said.has(l.text))) for (const l of lines) said.delete(l.text);
    const line = lines.find((l) => !said.has(l.text));
    if (line) said.add(line.text);
    return line;
  };
}

/** Il a vu le visiteur aller d'une réponse à l'autre. */
export const hesitations: Line[] = [
  { text: "Vous avez l'air d'hésiter. Je peux comparer." },
  { text: "Le téléphone ne répondra pas à votre place. Moi non plus, mais je peux comparer." },
  { text: "Prenez votre temps. Si ça peut aider, j'ai un avis sur les deux." },
];

const ms = (n: number) => `${n} ms`;

/** « Aide-moi ici » : ce que change chaque réponse, sans choisir à la place du visiteur. */
export function helpFor(day: Day): string {
  switch (day.step) {
    case "dawn":
      return `Rien à décider encore : « Commencer la journée ». Retenez ${clock(leaveBefore)}. Partir plus tard, c'est finir la marche en pleine chaleur.`;
    case "radio":
      return `Le panneau pèse 1 kg, et on peut vous joindre les ${raid.days} jours. Deux heures par jour, c'est un sac plus léger, mais personne ne peut vous prévenir le reste du temps.`;
    case "panels":
      return `Les panneaux seront propres dans les deux cas. Avec le robot, vous partez à ${clock(departure({ step: "panels", cleaner: "guard" }))}. À la main, à ${clock(departure({ step: "panels", cleaner: "me" }))}, déjà fatigué, mais encore avant ${clock(leaveBefore)}.`;
    case "reflex":
      return "Attendez le jaune, puis touchez. Trop tôt, l'essai est à refaire. Ce soir, si vous êtes bien plus lent, le téléphone vous conseillera de vous reposer. Vous pouvez aussi passer le test.";
    case "walk":
      return "Rien à décider : 35 minutes de marche. « Arriver » passe le trajet.";
    case "beacon":
      return "Rentrer : vous serez à l'ombre une demi-heure plus tôt, mais le vent de demain reste inconnu. Finir : vous saurez quand il se lève, et votre corps chauffera encore. L'alerte, elle, dit de rentrer.";
    case "back":
      return "Rien à décider : c'est le chemin du retour. « Arriver » passe le trajet.";
    case "pump": {
      const days = Math.floor((water.left - leakLitres.later) / water.litresPerDay);
      return `Maintenant : ${leakLitres.now} L perdus, mais une heure d'effort au soleil, et votre corps est déjà chaud. Ce soir : ${leakLitres.later} L perdus. Il resterait de l'eau pour ${days} jours, et vous en avez encore ${DAYS_LEFT} à passer ici.`;
    }
    case "blurred":
      return "Au milieu de la liste : « Aller à l'ombre ». Le reste peut attendre.";
    case "shade":
      return "Asseyez-vous sous la bâche. Puis touchez « J'y suis ».";
    case "wet":
      return "De l'eau sur la tête, la nuque et les bras. En séchant, elle vous refroidit. Puis « C'est fait ».";
    case "drink":
      return "Petites gorgées, sans vous presser. Puis « C'est bu ».";
    case "evening":
      return day.morningReflex
        ? `Même test que ce matin : ${ms(day.morningReflex)}. Au-delà de ${ms(Math.round(day.morningReflex * 1.2))}, le téléphone vous conseillera d'attendre un jour.`
        : "Attendez le jaune, puis touchez, trois fois. Sans test ce matin, le téléphone n'a rien à comparer : il se fiera à votre température.";
    case "decision": {
      const { wind: hour } = weather(day);
      const wind =
        day.stayed !== true
          ? "vous ne savez pas s'il y aura du vent"
          : hour === undefined
            ? "vous savez qu'il n'y aura pas de vent"
            : `vous savez que le vent se lève à ${at(hour)}, donc quand vous abriter`;
      const body =
        advice(day) === "postpone"
          ? "et vous n'avez pas fini de récupérer"
          : "et vous avez récupéré";
      return `Partir : ${wind}, ${body}. Attendre : un jour de repos, et ${water.litresPerDay} L d'eau en moins sur ${(water.left - leakLitres[day.pump ?? "later"]).toLocaleString("fr-FR")}.`;
    }
    case "snake":
      return "La surveiller : c'est long, mais on sait où elle est. La chasser : c'est rapide, mais on peut la perdre de vue. Dans les deux cas, la tente reste fermée.";
    case "sleep":
      return day.snake === "chase"
        ? "Rien à décider. Gardez la tente fermée, et demain, regardez sous les caisses avant d'y toucher."
        : "Rien à décider. Le robot fait sa ronde, vous pouvez dormir.";
    case "recap":
      return "« Vivre le lendemain » : une ou deux minutes, et vos choix d'aujourd'hui reviennent. La BD raconte déjà cette journée. Elle aura deux cases de plus demain soir.";
    case "sunrise":
      return knowsWind(day)
        ? "Rien à décider encore : « Marcher ». Vos mesures d'hier vous diront quand vous arrêter."
        : "Rien à décider encore : « Marcher ». Sans mesures, gardez un œil sur l'horizon.";
    case "stop": {
      const body = (push: boolean) => {
        const plan = { ...day, push };
        return trekBody(plan, tarpReady(plan)).toLocaleString("fr-FR", {
          maximumFractionDigits: 1,
        });
      };
      return `S'arrêter : un corps à ${body(false)} °C, et toute la journée pour récupérer. Une heure de plus : on avance, mais le corps monte à ${body(true)} °C. L'alerte est à 38. Dans les deux cas, l'abri est prêt à temps.`;
    }
    case "signs":
      return "Monter l'abri : une demi-heure d'effort, perdue si rien ne vient. Vous asseoir : rien à perdre, sauf si la tempête vient. Personne ne peut vous dire laquelle est la bonne.";
    case "measures":
      return `Y retourner : une heure et demie de marche et de mesures, à la fraîche, et vous saurez pour le vent. Vous recoucher : plus de repos, mais la même question. Il fait ${Math.round(airTemperature(hourOf(day)))} °C.`;
    case "reading":
      return "Rien à décider : les mesures sont finies. « Rentrer » vous ramène au camp avant la chaleur.";
    case "crates":
      return "Attendre : elle partira chercher un coin plus frais. Les biscuits : vous mangez tout de suite, il en manquera un peu sur la route. Dans les deux cas, pas de main sous les caisses.";
    case "tidy":
      return isCalm(day)
        ? "Préparer : une demi-heure, et demain vous partez sans chercher vos chaussettes. Dormir : plus de repos, et le sac attend."
        : "Protéger le camp : une demi-heure d'effort, et des panneaux propres après la tempête. Dormir : plus de repos, et un coup de balai demain.";
    case "storm":
      return "Faites ce que dit l'écran. Il n'y a qu'une chose à faire, et c'est la bonne.";
    case "voice":
      return decided(day).radio === "panel"
        ? "Rien à décider. « Rester en ligne » : la radio est branchée sur le panneau solaire, elle tiendra."
        : "L'allumer : l'équipe sait que vous allez bien, et la batterie baisse un peu. Attendre : la batterie est gardée, mais l'équipe passe l'après-midi sans nouvelles.";
    case "calm":
      return "Rien à décider. Le téléphone n'a rien à dire, alors il ne dit rien. Essayez, ça repose.";
    case "end":
      return day.stayed === true
        ? "Recommencez en changeant un seul choix : à la station météo, rentrez dès l'alerte. Comparez vos deux lendemains."
        : "Recommencez en changeant un seul choix : à la station météo, finissez les mesures. Comparez vos deux lendemains.";
  }
}

/** Le mode Clippy : il devine ce que vous faites, et il insiste. */
const guesses: Partial<Record<Step, string>> = {
  dawn: "commencer une journée",
  radio: "choisir une radio",
  panels: "regarder du sable",
  reflex: "toucher un bouton",
  beacon: "mesurer du vent",
  pump: "perdre de l'eau",
  evening: "toucher encore un bouton",
  decision: "prendre une décision",
  snake: "rester dans une tente",
  sleep: "dormir",
  recap: "lire un bilan",
  signs: "regarder l'horizon",
  measures: "vous reposer",
  crates: "prendre un petit déjeuner",
  tidy: "ne rien faire",
  calm: "ranger un téléphone",
  end: "lire un bilan",
};
const insistence = [
  "Vous n'avez pas répondu. Je repose la question : vous voulez de l'aide ?",
  "Hé ! Regardez ! Un bouton !",
  "Je suis toujours là. Vous aussi. Vous voulez de l'aide ?",
];

export function nag(step: Step, times: number): string {
  const turn = times % (insistence.length + 1);
  return turn === 0
    ? `On dirait que vous essayez de ${guesses[step] ?? "marcher"}. Vous voulez de l'aide ?`
    : (insistence[turn - 1] ?? "");
}
