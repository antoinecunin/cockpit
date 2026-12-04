import { DAYS_LEFT, raid, water } from "../mission/stock";
import type { Place } from "../scene/createScene";

/** Une vraie page, ouverte et relue. */
export interface Source {
  title: string;
  /** Qui la publie. */
  publisher: string;
  url: string;
}

type Point = [x: number, y: number, z: number];

/** Un objet du décor sur lequel on peut cliquer. */
export interface SceneObject {
  id: string;
  name: string;
  /** Sur téléphone, seuls ces objets montrent leur repère, en arrivant. */
  landmark?: boolean;
  /** Les lieux où on le voit bien. */
  places: Place[];
  /** Son nom dans la scène 3D, ou une zone du sol : des points [x, z]. */
  shape: string | [x: number, z: number][];
  /** Où Gil se pose, mesuré depuis l'objet. */
  perch: Point;
  /** Il se pose par terre, à cet endroit de la scène (y : hauteur au-dessus du sol). */
  onGround?: boolean;
  /** Ce qu'en dit Gil. */
  gil: string;
  /** Ce qu'en dit le carnet de l'explorateur. */
  notes: [string, string, string];
  /** Ce qui existe pour de vrai, d'après les sources. */
  fact: string;
  sources: Source[];
}

const waterDays = Math.floor(water.left / water.litresPerDay);
const litres = water.left.toLocaleString("fr-FR");

/** Du plus loin au plus près : c'est aussi l'ordre de la touche Tab. */
export const objects: SceneObject[] = [
  {
    id: "dune",
    name: "La dune",
    places: ["camp", "leak"],
    shape: [
      [1, -112],
      [14, -110],
      [25, -100],
      [20, -62],
      [0, -66],
    ],
    perch: [8, 0, -80],
    onGround: true,
    gil: "Il l'a montée une fois. Le lendemain, le vent avait effacé tous ses pas.",
    notes: [
      "Une quarantaine de mètres de haut. Le sable y descend un pas sur deux.",
      "Le vent la déplace grain par grain. Ma tente est loin, exprès.",
      "De là-haut, on voit le camp entier. Il est tout petit.",
    ],
    fact: "Dans le Namib, les longues dunes montent à environ 100 mètres. Leur rouge vient de l'oxyde de fer qui couvre le sable.",
    sources: [
      {
        title: "Sandscapes of the Namib Desert",
        publisher: "NASA Earth Observatory, en anglais",
        url: "https://science.nasa.gov/earth/earth-observatory/sandscapes-of-the-namib-desert-146138",
      },
    ],
  },
  {
    id: "water",
    name: "Les réservoirs d'eau",
    places: ["camp", "leak"],
    shape: "tank",
    perch: [0, 1.22, 0.1],
    gil: "Deux réservoirs pleins d'eau, et toujours pas de baignoire pour oiseaux.",
    notes: [
      "Deux réservoirs de 1 000 litres, posés à l'ombre. Personne ne viendra les remplir.",
      `J'utilise ${water.litresPerDay} litres par jour : boire, cuisiner, mouiller mes vêtements.`,
      `Ce matin, il restait ${litres} litres. C'est ${waterDays} jours d'eau, et il m'en faut ${DAYS_LEFT}.`,
    ],
    fact: "Pour un effort modéré dans la chaleur, on conseille un verre d'eau (240 ml) toutes les 15 à 20 minutes.",
    sources: [
      {
        title: "Heat Stress: Workplace Recommendations",
        publisher: "CDC, santé publique américaine, en anglais",
        url: "https://www.cdc.gov/niosh/heat-stress/recommendations/index.html",
      },
    ],
  },
  {
    id: "antenna",
    name: "L'antenne",
    places: ["camp"],
    shape: "antenna",
    perch: [0, 0.88, -0.16],
    gil: "Elle regarde le ciel toute la journée. Moi, elle ne m'a jamais remarqué.",
    notes: [
      "Plate, et pas plus grande qu'une valise. Elle vise un satellite.",
      "C'est mon seul lien avec l'équipe : mes messages et mes mesures passent par là.",
      "Aux heures les plus chaudes, elle se coupe. Le réseau revient le soir.",
    ],
    fact: "Un camion monté par le CNES et le CHU de Toulouse a servi à suivre des personnes diabétiques loin des hôpitaux. Les examens partaient par satellite.",
    sources: [{ title: "La santé", publisher: "CNES", url: "https://cnes.fr/dossiers/sante" }],
  },
  {
    id: "tent",
    landmark: true,
    name: "La tente",
    places: ["camp", "leak"],
    shape: "tent",
    perch: [0, 2.38, 0],
    gil: "Il ferme bien la porte tous les soirs. Son plus proche voisin, c'est moi.",
    notes: [
      "Cinq mètres de large, et je tiens debout au milieu.",
      "J'y dors, et j'y range tout ce qui craint le sable.",
      "Je la ferme toujours : un serpent aussi cherche l'ombre.",
    ],
    fact: "Stéphane Lévin a passé 121 jours seul dans l'Arctique, dont 106 sans voir le soleil.",
    sources: [
      {
        title: "Qui est Stéphane Lévin, l'explorateur ?",
        publisher: "Stéphane Lévin",
        url: "https://www.stephanelevin.com/stephane-levin-explorateur/",
      },
    ],
  },
  {
    id: "panels",
    name: "Les panneaux solaires",
    places: ["camp"],
    shape: "panels",
    perch: [0.1, 1, -0.48],
    gil: "À midi, on y cuirait un œuf. Je préfère ne pas y penser.",
    notes: [
      "Quatre panneaux. Ils chargent le téléphone, la radio, le 4x4 et le petit robot.",
      "Le vent les couvre de sable, et le courant baisse. Il faut les brosser souvent.",
      "Pas de moteur, pas d'essence, pas de bruit.",
    ],
    fact: "Sur Mars, des tourbillons de vent ont nettoyé les panneaux des robots de la NASA. Ils ont tenu plus longtemps.",
    sources: [
      {
        title: "Opportunity: Waiting for the Dust to Settle",
        publisher: "NASA, vidéo en anglais",
        url: "https://www.jpl.nasa.gov/videos/opportunity-waiting-for-the-dust-to-settle/",
      },
    ],
  },
  {
    id: "truck",
    landmark: true,
    name: "Le 4x4",
    places: ["camp", "leak", "beacon"],
    shape: "truck",
    perch: [-0.02, 2.02, 0.2],
    gil: "Il l'appelle sa mule. Je n'ai jamais vu une mule attendre une mise à jour.",
    notes: [
      "Son vrai nom : QrX16. Personne au volant, il me suit tout seul.",
      `Pour le voyage, il porte ${raid.litres} litres d'eau et une caisse de matériel.`,
      "Si je vais mal, je m'assois dessus. Il me ramène au camp sans que je touche à rien.",
    ],
    fact: "Sur Mars, le robot Perseverance dessine une carte en 3D de ce qu'il a devant lui et contourne les obstacles sans aide.",
    sources: [
      {
        title: "NASA's Self-Driving Perseverance Mars Rover “Takes the Wheel”",
        publisher: "NASA, en anglais",
        url: "https://www.jpl.nasa.gov/news/nasas-self-driving-perseverance-mars-rover-takes-the-wheel",
      },
    ],
  },
  {
    id: "guard",
    name: "Le petit robot",
    places: ["camp", "leak"],
    shape: "guard",
    perch: [-5.4, 0, 4.1],
    onGround: true,
    gil: "Il tourne en rond toute la journée, et tout le monde trouve ça très bien.",
    notes: [
      "Son vrai nom : CH2019. Il est long comme mon bras et fait le tour du camp jour et nuit.",
      "S'il voit un serpent, il s'arrête, l'éclaire et fait vibrer mon téléphone.",
      "Il a aussi une brosse. Les jours de vent, il nettoie les panneaux à ma place.",
    ],
    fact: "Dans le désert du Néguev, en Israël, près de 100 robots nettoyaient déjà les panneaux d'une centrale solaire en 2014, chaque nuit.",
    sources: [
      {
        title: "How to Clean All Those Solar Panels? Get Robots to Do It",
        publisher: "National Geographic, 2014, en anglais",
        url: "https://www.nationalgeographic.com/environment/article/how-to-clean-all-those-solar-panels-get-robots-to-do-it",
      },
    ],
  },
  {
    id: "tree",
    name: "L'arbre mort",
    places: ["camp", "leak"],
    shape: "stump",
    perch: [-0.5, 1, 0],
    gil: "Mort depuis des siècles, et toujours le meilleur fauteuil du camp.",
    notes: [
      "Un acacia. Il y avait de l'eau ici, puis les dunes ont barré la rivière.",
      "Il est mort debout. L'air est si sec que le bois ne pourrit pas.",
      "Je n'en brûle pas une branche. C'est la place de Gil.",
    ],
    fact: "À Deadvlei, en Namibie, les arbres seraient morts il y a 600 à 700 ans. Ils tiennent encore debout.",
    sources: [
      {
        title: "Deadvlei, en Namibie",
        publisher: "Discover Wildlife, en anglais",
        url: "https://www.discoverwildlife.com/environment/deadvlei-namibia",
      },
    ],
  },
  {
    id: "station",
    landmark: true,
    name: "La station météo",
    places: ["beacon"],
    shape: "station",
    perch: [0, 3, 0],
    gil: "Elle étudie le vent sans jamais voler. Chacun son métier.",
    notes: [
      "Elle mesure le vent et la température, à 1,5 kilomètre du camp.",
      "Elle a son propre petit panneau solaire. Elle travaille quand je dors.",
      "Si le vent se lève, je ne pars pas. Elle le voit avant moi.",
    ],
    fact: "Dans le Namib, un vrai réseau de 11 stations météo mesure le vent, la température et le brouillard.",
    sources: [
      {
        title: "Lifting the fog in the central Namib: where did it come from?",
        publisher: "Université de Bâle et institut Gobabeb, 2019, PDF en anglais",
        url: "https://meetingorganizer.copernicus.org/IFDA2019/IFDA2019-115.pdf",
      },
    ],
  },
  {
    id: "backpack",
    name: "Le sac à dos",
    places: ["beacon"],
    shape: "backpack",
    perch: [32.1, 0.43, -32.4], // sur le rocher : on ne se pose pas sur quelqu'un qui a trop chaud
    onGround: true,
    gil: "Demain, il pèsera presque 70 kilos. Moi, une livre, plumes comprises.",
    notes: [
      "Aujourd'hui, juste de quoi tenir la matinée : de l'eau, la radio, des outils.",
      `Demain, presque 70 kilos, pour ${raid.days} jours de marche.`,
      "Le téléphone coche la liste avec moi. Fatigué, on oublie toujours quelque chose.",
    ],
    fact: "En Afghanistan, certains soldats américains portaient environ 68 kilos, presque leur propre poids.",
    sources: [
      {
        title: "25 years of military load carriage",
        publisher: "Article scientifique, PubMed Central, en anglais",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12665945/",
      },
    ],
  },
];
