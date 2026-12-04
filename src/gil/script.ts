import type { Vector3 } from "three";
import { BEACON, BEACON_ROCK } from "../scene/camp";
import { STUMP } from "../scene/nature";
import { SHELTER_PERCH, STORM_PERCH, TREK_ROCK } from "../scene/trip";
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
  line?: Line | undefined;
}

/** Où se tient Gil pendant un moment de la journée. Ce qu'il dit est dans `lines.ts`. */
export interface Act {
  /** Point d'où il arrive, hors du cadre. Sans lui, il part d'où il est. */
  from?: Vector3;
  at: Vector3;
  /** Où il va bouder. Sans lui, il boude sur place. */
  sulkAt?: Vector3;
  hot?: boolean;
  /** Il dort, sauf s'il a quelque chose à dire. */
  night?: boolean;
}

const crates = above(-4.85, 1.27, -5.4);
const stump = above(STUMP.x - 0.5, 1, STUMP.z);

/** Le haut de la tente, d'où il tourne le dos à tout le monde. */
const tent = above(-8.2, 2.4, -5.2);

export const acts = {
  // le matin, il est déjà là
  dawn: { from: stump, at: stump, sulkAt: tent },
  radio: { at: stump, sulkAt: tent },
  panel: { at: stump, sulkAt: tent },
  rationed: { at: stump, sulkAt: tent },
  beacon: {
    from: above(BEACON.x - 9, 6, BEACON.z - 3),
    at: above(BEACON_ROCK.x, 0.43, BEACON_ROCK.z),
    hot: true,
  },
  leak: { from: above(-9, 6, -10), at: crates, sulkAt: tent, hot: true },
  shade: { from: above(-9, 6, -10), at: crates, hot: true },
  evening: { from: above(-8, 6, -10), at: stump, sulkAt: tent },
  night: { at: stump, sulkAt: tent, night: true },
  // en voyage : un rocher au bord du chemin, puis le sable à l'abri du 4x4 (voir `scene/trip.ts`)
  trek: { from: above(-30, 5, -60), at: above(TREK_ROCK.x, 0.36, TREK_ROCK.z) },
  storm: { at: above(STORM_PERCH.x, 0, STORM_PERCH.z) },
  shelter: { at: above(SHELTER_PERCH.x, 0, SHELTER_PERCH.z) },
} satisfies Record<string, Act>;

export type ActName = keyof typeof acts;
