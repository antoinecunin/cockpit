import type { Vector3 } from "three";
import { BEACON, BEACON_ROCK } from "../scene/camp";
import { STUMP } from "../scene/nature";
import { above } from "../scene/world";

/** Une phrase de Gil. `more` creuse le même sujet. */
export interface Line {
  text: string;
  more?: string;
  /** À la place de `more` : ouvre une page. */
  open?: () => void;
}

export interface Stop {
  at: Vector3;
  line?: Line;
  /** Secondes passées là avant de repartir. */
  stay?: number;
  asleep?: boolean;
}

/** Ce que fait Gil pendant un moment de la journée. */
export interface Act {
  /** Point d'où il arrive, hors du cadre. Sans lui, il part d'où il est. */
  from?: Vector3;
  stops: [Stop, ...Stop[]];
  /** Ce qu'il raconte quand on vient lui parler. */
  chat: [Line, ...Line[]];
  hot?: boolean;
  night?: boolean;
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
  more: "On a testé des corbeaux comme moi jusqu'à 52 °C. Ils n'ont pas demandé à y retourner.",
};

const crates = above(-4.85, 1.27, -5.4);
const stump = above(STUMP.x - 0.5, 1, STUMP.z);

export const acts = {
  dawn: {
    from: above(-6, 5, -12),
    stops: [
      {
        at: stump,
        line: { text: "Trente-sept jours qu'il parle à son téléphone. Et c'est moi le bavard." },
      },
    ],
    chat: [trees, beetle, viper],
  },
  radio: {
    stops: [
      {
        at: stump,
        line: { text: "Une radio à plat, en plein soleil. Il fallait le faire." },
      },
    ],
    chat: [trees, beetle, viper],
  },
  panel: {
    stops: [{ at: stump, line: { text: "Un kilo de plus sur le dos. Moi, je voyage à vide." } }],
    chat: [trees, beetle, viper],
  },
  rationed: {
    stops: [
      {
        at: stump,
        line: { text: "Deux heures de radio par jour. Il suffira d'avoir ses ennuis à l'heure." },
      },
    ],
    chat: [trees, beetle, viper],
  },
  beacon: {
    from: above(BEACON.x - 9, 6, BEACON.z - 3),
    stops: [{ at: above(BEACON_ROCK.x, 0.43, BEACON_ROCK.z), line: heat }],
    chat: [viper, beetle],
    hot: true,
  },
  leak: {
    from: above(-9, 6, -10),
    stops: [{ at: crates, line: { text: "Une flaque, ici ? Surtout, ne réparez rien." } }],
    chat: [beetle, heat],
    hot: true,
  },
  shade: {
    // l'explorateur est épuisé : Gil montre l'ombre et se tait
    from: above(-9, 6, -10),
    stops: [{ at: crates }],
    chat: [{ text: "Il reste de la place à l'ombre." }],
    hot: true,
  },
  evening: {
    from: above(-8, 6, -10),
    stops: [{ at: stump, line: trees }],
    chat: [beetle, viper, heat],
  },
  night: {
    stops: [{ at: stump, asleep: true }],
    chat: [{ text: "La nuit, voyez ça avec le robot." }],
    night: true,
  },
} satisfies Record<string, Act>;

export type ActName = keyof typeof acts;
