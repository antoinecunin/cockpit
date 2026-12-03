import { clock, leaveBefore } from "../../day/day";
import type { Source } from "../../decor/objects";
import { BODY_ALERT } from "../../mission/body";
import { water } from "../../mission/stock";

export type Verdict = "Vrai" | "En partie" | "Inventé";

export interface Fact {
  /** Ce qu'on voit dans l'histoire. */
  story: string;
  verdict: Verdict;
  /** Ce qu'il en est en vrai. */
  truth: string;
  sources: Source[];
}

const niosh: Source = {
  title: "Travail à la chaleur, critères de 2016",
  publisher: "NIOSH, santé au travail, États-Unis, en anglais",
  url: "https://www.cdc.gov/niosh/docs/2016-106/pdfs/2016-106.pdf",
};
const subject: Source = {
  title: "Sujet 2018\u00a0: l'explorateur en conditions extrêmes",
  publisher: "Nuit de l'Info",
  url: "https://www.nuitdelinfo.com/archives/2018/sujet.pdf",
};
const explorer: Source = {
  title: "Comment je suis devenu explorateur",
  publisher: "L'Étudiant",
  url: "https://www.letudiant.fr/metiers/metiers---portraits-de-pros/comment-je-suis-devenu-explorateur-11605.html",
};

export const desert: Fact[] = [
  {
    story: "Des arbres morts, encore debout",
    verdict: "Vrai",
    truth:
      "À Deadvlei, en Namibie, les dunes ont coupé une rivière. Les arbres seraient morts il y a 600\u00a0à\u00a0700\u00a0ans. Il fait trop sec pour qu'ils pourrissent.",
    sources: [
      {
        title: "Deadvlei, la forêt morte",
        publisher: "BBC Wildlife, en anglais",
        url: "https://www.discoverwildlife.com/environment/deadvlei-namibia",
      },
    ],
  },
  {
    story: "Une vipère cachée dans le sable",
    verdict: "Vrai",
    truth:
      "La vipère de Péringuey a les yeux sur le dessus de la tête. Enterrée, elle guette les lézards. Sa morsure fait mal et gonfle, mais on ne la juge pas mortelle.",
    sources: [
      {
        title: "Péringuey's Adder",
        publisher: "African Snakebite Institute, en anglais",
        url: "https://www.africansnakebiteinstitute.com/snake/peringueys-adder/",
      },
    ],
  },
  {
    story: "Un scarabée qui boit le brouillard",
    verdict: "Vrai",
    truth:
      "Tête en bas, face au vent, il laisse le brouillard se poser sur son dos. Les gouttes coulent jusqu'à sa bouche.",
    sources: [
      {
        title: "Récolter le brouillard chez les scarabées du Namib",
        publisher: "Frontiers in Zoology, 2010, en anglais",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2918599/",
      },
    ],
  },
  {
    story: "Gil, le corbeau qui parle",
    verdict: "En partie",
    truth:
      "Le corbeau pie vit bien dans le Namib. Des chercheurs en ont observé dans un air à 52\u00a0°C\u00a0: il halète pour se refroidir. Les corbeaux sont malins. Pas à ce point.",
    sources: [
      {
        title: "Corbeaux pies, plomb et chaleur",
        publisher: "Université de Pretoria, 2024, en anglais",
        url: "https://repository.up.ac.za/items/27c4c497-efac-4b57-a95d-a8fc0fc6de97",
      },
      {
        title: "Atlas des oiseaux d'Afrique australe",
        publisher: "SABAP, en anglais",
        url: "https://sabap2.birdmap.africa/docs/sabap1/548.pdf",
      },
    ],
  },
  {
    story: "47\u00a0°C tout l'après-midi",
    verdict: "En partie",
    truth:
      "Le sujet parle de «\u00a0bouffées d'air à 47°\u00a0». Nous en avons fait tout un après-midi. À Gobabeb, une station du Namib, le record est de 42,3\u00a0°C.",
    sources: [
      subject,
      {
        title: "Gobabeb, tableau du climat",
        publisher: "Wikipédia, en anglais",
        url: "https://en.wikipedia.org/wiki/Gobabeb",
      },
    ],
  },
];

export const body: Fact[] = [
  {
    story: `Le capteur vibre à ${BODY_ALERT}\u00a0°C`,
    verdict: "En partie",
    truth:
      "L'OMS déconseille de dépasser 38\u00a0°C dans le corps quand on travaille dur, jour après jour. Mais ici, sa température est calculée, pas mesurée. Ce n'est pas un avis médical.",
    sources: [niosh],
  },
  {
    story: `Partir avant ${clock(leaveBefore)}`,
    verdict: "En partie",
    truth:
      "Le calcul existe\u00a0: l'indice WBGT compte aussi le soleil et l'humidité. Plus l'effort est dur, plus la limite est basse. La météo du jour, elle, est inventée.",
    sources: [
      niosh,
      {
        title: "Calcul de l'indice WBGT",
        publisher: "OSHA, sécurité au travail, États-Unis, en anglais",
        url: "https://www.osha.gov/otm/section-3-health-hazards/chapter-4",
      },
      {
        title: "Formule de Stull pour l'humidité",
        publisher: "NCAR, recherche sur l'atmosphère, en anglais",
        url: "https://www.ncl.ucar.edu/Document/Functions/Contributed/wetbulb_stull.shtml",
      },
    ],
  },
  {
    story: `${water.litresPerDay}\u00a0litres d'eau par jour`,
    verdict: "Vrai",
    truth:
      "L'armée britannique prévoit 8 à 12\u00a0litres par personne et par jour dans les cas extrêmes. Boire bien plus devient dangereux aussi.",
    sources: [
      {
        title: "Boire quand il fait chaud",
        publisher: "Ministère de la Défense britannique, en anglais",
        url: "https://assets.publishing.service.gov.uk/media/66606e4a0c8f88e868d3361c/Annex_F_-_hydration_guidance.pdf",
      },
    ],
  },
  {
    story: "À l'ombre, mouillé, à petites gorgées",
    verdict: "Vrai",
    truth:
      "Ce sont les gestes conseillés contre un coup de chaleur. Le premier reste d'appeler les secours. En France\u00a0: le 15 ou le 112.",
    sources: [
      {
        title: "Travail à la chaleur\u00a0: effets sur la santé",
        publisher: "INRS",
        url: "https://www.inrs.fr/risques/chaleur/accidents-effets-sante.html",
      },
    ],
  },
  {
    story: "Un seul bouton, puis un écran rouge",
    verdict: "Vrai",
    truth:
      "La forte chaleur gêne surtout les tâches compliquées\u00a0: le téléphone n'affiche plus qu'un geste. La nuit, une faible lumière rouge laisse les yeux habitués au noir.",
    sources: [
      {
        title: "Chaleur, froid, altitude et pensée",
        publisher: "Frontiers in Physiology, 2015, en anglais",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4701920/",
      },
      {
        title: "L'œil dans le noir et les lampes rouges",
        publisher: "Parcs nationaux des États-Unis, en anglais",
        url: "https://www.nps.gov/articles/dark-adaptation-of-the-human-eye-and-the-value-of-red-flashlights.htm",
      },
    ],
  },
  {
    story: "Le test de réflexes",
    verdict: "En partie",
    truth:
      "Quand on manque de sommeil, on réagit plus lentement. Le vrai test dure 3\u00a0minutes ou plus. Le nôtre compte trois essais\u00a0: il donne une idée, pas une preuve.",
    sources: [
      {
        title: "Un test de vigilance en 3\u00a0minutes",
        publisher: "Acta Astronautica, 2011, en anglais",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3197786/",
      },
    ],
  },
  {
    story: "«\u00a0Reposez-vous demain\u00a0»",
    verdict: "Inventé",
    truth:
      "Le conseil tombe si le corps a dépassé 38,35\u00a0°C ou si les réflexes ont ralenti de 20\u00a0%. Ces deux seuils sont les nôtres. Aucun médecin ne les a validés.",
    sources: [],
  },
];

export const adventure: Fact[] = [
  {
    story: "Un homme seul, 121\u00a0jours",
    verdict: "Inventé",
    truth:
      "L'explorateur n'existe pas. Les 121\u00a0jours et les deux robots viennent du sujet. Ses choix et ce qui lui arrive viennent de nous.",
    sources: [subject],
  },
  {
    story: "Les réserves, les pannes, l'équipe",
    verdict: "Inventé",
    truth:
      "Nous avons choisi les chiffres pour que le compte soit juste. Les appels, la coupure et le message de secours sont écrits d'avance\u00a0: personne n'est prévenu pour de vrai.",
    sources: [],
  },
  {
    story: "Et Stéphane Lévin\u00a0?",
    verdict: "Vrai",
    truth:
      "Il a passé 121\u00a0jours seul dans l'Arctique canadien, et porté le sujet dont ce site s'inspire. Notre histoire n'est pas la sienne\u00a0: nous n'avons repris ni sa vie, ni ses mots.",
    sources: [explorer, subject],
  },
];
