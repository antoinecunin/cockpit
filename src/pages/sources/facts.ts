import { clock, leaveBefore } from "../../day/day";
import type { Source } from "../../decor/objects";
import { BODY_ALERT } from "../../mission/body";
import { raid, water } from "../../mission/stock";
import type { DrawingName } from "./Drawing";

export interface Fact {
  /** Ce qui saute aux yeux : un dessin ou un chiffre. */
  mark: { drawing: DrawingName } | { figure: string };
  title: string;
  text: string;
  sources: Source[];
}

const niosh: Source = {
  title: "Travail à la chaleur, critères de 2016 (en anglais)",
  publisher: "NIOSH, santé au travail, États-Unis",
  url: "https://www.cdc.gov/niosh/docs/2016-106/pdfs/2016-106.pdf",
};
export const subject: Source = {
  title: "Sujet 2018 : l'explorateur en conditions extrêmes",
  publisher: "Nuit de l'Info",
  url: "https://www.nuitdelinfo.com/archives/2018/sujet.pdf",
};
export const explorer: Source = {
  title: "Comment je suis devenu explorateur",
  publisher: "L'Étudiant",
  url: "https://www.letudiant.fr/metiers/metiers---portraits-de-pros/comment-je-suis-devenu-explorateur-11605.html",
};

export const body: Fact[] = [
  {
    mark: { figure: `${BODY_ALERT},0 °C` },
    title: "Le capteur vibre",
    text: "L'OMS déconseille de dépasser 38 °C dans le corps quand on travaille dur, jour après jour. On n'est pas encore malade. C'est le moment de s'arrêter.",
    sources: [niosh],
  },
  {
    mark: { figure: clock(leaveBefore) },
    title: "L'heure limite pour partir",
    text: "Le thermomètre ne suffit pas. L'indice WBGT compte aussi le soleil et l'humidité. Plus l'effort est dur, plus la limite est basse. L'outil en tire une heure.",
    sources: [
      niosh,
      {
        title: "Calcul de l'indice WBGT (en anglais)",
        publisher: "OSHA, sécurité au travail, États-Unis",
        url: "https://www.osha.gov/otm/section-3-health-hazards/chapter-4",
      },
      {
        title: "Formule de Stull pour l'humidité (en anglais)",
        publisher: "NCAR, recherche sur l'atmosphère",
        url: "https://www.ncl.ucar.edu/Document/Functions/Contributed/wetbulb_stull.shtml",
      },
    ],
  },
  {
    mark: { figure: `${water.litresPerDay} L` },
    title: "L'eau d'une journée",
    text: "L'armée britannique prévoit 8 à 12 litres par personne et par jour dans les cas extrêmes. Boire bien plus devient dangereux aussi.",
    sources: [
      {
        title: "Boire quand il fait chaud (en anglais)",
        publisher: "Ministère de la Défense britannique",
        url: "https://assets.publishing.service.gov.uk/media/66606e4a0c8f88e868d3361c/Annex_F_-_hydration_guidance.pdf",
      },
    ],
  },
  {
    mark: { drawing: "shade" },
    title: "À l'ombre, mouillé, à petites gorgées",
    text: "Ce sont les gestes conseillés contre un coup de chaleur. Le premier reste d'appeler les secours. En France : le 15 ou le 112.",
    sources: [
      {
        title: "Travail à la chaleur : effets sur la santé",
        publisher: "INRS",
        url: "https://www.inrs.fr/risques/chaleur/accidents-effets-sante.html",
      },
    ],
  },
  {
    mark: { drawing: "screen" },
    title: "L'écran qui se vide",
    text: "La forte chaleur gêne surtout les tâches compliquées. Les plus simples résistent mieux. D'où une seule consigne, un seul bouton.",
    sources: [
      {
        title: "Chaleur, froid, altitude et pensée (en anglais)",
        publisher: "Frontiers in Physiology, 2015",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4701920/",
      },
    ],
  },
  {
    mark: { figure: "3 min" },
    title: "Le test de réflexes",
    text: "Quand on manque de sommeil, on réagit plus lentement. Le vrai test dure 3 minutes ou plus. Le nôtre compte trois essais : il donne une idée, pas une preuve.",
    sources: [
      {
        title: "Un test de vigilance en 3 minutes (en anglais)",
        publisher: "Acta Astronautica, 2011",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3197786/",
      },
    ],
  },
  {
    mark: { drawing: "night" },
    title: "L'écran rouge, la nuit",
    text: "Une faible lumière rouge laisse les yeux habitués au noir. Une lumière blanche les oblige à tout recommencer.",
    sources: [
      {
        title: "L'œil dans le noir et les lampes rouges (en anglais)",
        publisher: "Parcs nationaux des États-Unis",
        url: "https://www.nps.gov/articles/dark-adaptation-of-the-human-eye-and-the-value-of-red-flashlights.htm",
      },
    ],
  },
];

export const desert: Fact[] = [
  {
    mark: { drawing: "tree" },
    title: "Les arbres morts",
    text: "À Deadvlei, une rivière débordait. Les dunes l'ont coupée. Les arbres seraient morts il y a 600 à 700 ans, et il fait trop sec pour qu'ils pourrissent.",
    sources: [
      {
        title: "Deadvlei, la forêt morte (en anglais)",
        publisher: "BBC Wildlife",
        url: "https://www.discoverwildlife.com/environment/deadvlei-namibia",
      },
    ],
  },
  {
    mark: { drawing: "beetle" },
    title: "Le scarabée qui fait le poirier",
    text: "Tête en bas, face au vent, il laisse le brouillard se poser sur son dos. L'eau coule jusqu'à sa bouche.",
    sources: [
      {
        title: "Récolter le brouillard chez les scarabées du Namib (en anglais)",
        publisher: "Frontiers in Zoology, 2010",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2918599/",
      },
    ],
  },
  {
    mark: { drawing: "viper" },
    title: "Le sable a deux yeux",
    text: "La vipère de Péringuey a les yeux sur le dessus de la tête. Enterrée, elle guette les lézards. Sa morsure fait mal et gonfle, mais on ne la juge pas mortelle.",
    sources: [
      {
        title: "Péringuey's Adder (en anglais)",
        publisher: "African Snakebite Institute",
        url: "https://www.africansnakebiteinstitute.com/snake/peringueys-adder/",
      },
    ],
  },
  {
    mark: { drawing: "crow" },
    title: "Gil est un corbeau pie",
    text: "On croise bien l'espèce dans le Namib. Des chercheurs ont observé ces corbeaux dans un air à 52 °C, et quelques-uns à 54 °C. Pour se refroidir, ils halètent.",
    sources: [
      {
        title: "Corbeaux pies, plomb et chaleur (en anglais)",
        publisher: "Université de Pretoria, 2024",
        url: "https://repository.up.ac.za/items/27c4c497-efac-4b57-a95d-a8fc0fc6de97",
      },
      {
        title: "Atlas des oiseaux d'Afrique australe (en anglais)",
        publisher: "SABAP",
        url: "https://sabap2.birdmap.africa/docs/sabap1/548.pdf",
      },
    ],
  },
];

export interface Invention {
  title: string;
  text: string;
  source?: Source;
}

export const invented: Invention[] = [
  {
    title: "L'explorateur et son camp",
    text: "Il n'existe pas. Ses 121 jours et ses deux robots viennent du sujet. Ses choix, ses pannes et ce qui lui arrive le lendemain viennent de nous.",
    source: subject,
  },
  {
    title: "47 °C à l'ombre",
    text: "Le sujet parle de « bouffées d'air à 47° ». Nous en avons fait toute une après-midi. C'est plus que le record de Gobabeb, une station du Namib : 42,3 °C.",
    source: {
      title: "Gobabeb, tableau du climat (en anglais)",
      publisher: "Wikipédia",
      url: "https://en.wikipedia.org/wiki/Gobabeb",
    },
  },
  {
    title: "La température de son corps",
    text: "Un calcul simplifié, minute par minute, selon l'effort et la chaleur. Ce n'est ni une mesure, ni un avis médical.",
  },
  {
    title: "« Reposez-vous demain »",
    text: "Le conseil tombe si le corps a dépassé 38,35 °C ou si les réflexes ont ralenti de 20 %. Ces deux seuils sont les nôtres. Aucun médecin ne les a validés.",
  },
  {
    title: "Les réserves",
    text: `Deux cuves, des caisses de vivres, ${raid.litres} L pour ${raid.days} jours de marche, une radio qui tient 2 jours. Nos chiffres, choisis pour que le compte soit juste.`,
  },
  {
    title: "Le réseau et l'équipe",
    text: "La coupure de l'après-midi, les appels et le message de secours sont écrits d'avance. Personne n'est prévenu pour de vrai.",
  },
  {
    title: "Ce que dit Gil",
    text: "Les corbeaux sont malins. Pas à ce point.",
  },
];
