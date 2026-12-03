export interface Gesture {
  /** Inclinaisons de la tête à la suite, en degrés, avec leur durée. */
  poses: [seconds: number, tilt: number][];
  /** La pose gardée quand les animations sont réduites. */
  still: number;
  /** Ce qui s'écrit dans le décor, comme un bruit de BD. */
  sound: string;
}

const tap: Gesture["poses"] = [
  [0.14, 62],
  [0.18, 30],
];

export const gestures = {
  /** On traîne : il penche la tête. */
  wonder: {
    poses: [
      [1.3, -24],
      [0.9, 14],
      [1.1, -24],
    ],
    still: -24,
    sound: "?",
  },
  /** On traîne encore : il tapote du bec. */
  tap: { poses: [...tap, ...tap, ...tap, [0.5, 30], ...tap, ...tap], still: 62, sound: "Toc toc" },
  /** On hésite entre deux réponses : il regarde l'une, puis l'autre. */
  compare: {
    poses: [
      [0.8, -22],
      [0.8, 30],
      [0.7, -22],
      [0.7, 30],
    ],
    still: 30,
    sound: "Krr ?",
  },
  /** On s'est trompé de bouton : il montre l'ombre, sans un mot de plus. */
  shade: {
    poses: [
      [0.3, -20],
      [0.35, 22],
      [0.25, -8],
      [2.2, 22],
    ],
    still: 22,
    sound: "L'ombre, là",
  },
} satisfies Record<string, Gesture>;

export function duration(gesture: Gesture): number {
  return gesture.poses.reduce((total, [seconds]) => total + seconds, 0);
}

/** Inclinaison de la tête à cet instant du geste, ou rien s'il est fini. */
export function tiltAt(gesture: Gesture, seconds: number, still: boolean): number | undefined {
  if (still) return seconds < duration(gesture) ? gesture.still : undefined;
  let end = 0;
  for (const [length, tilt] of gesture.poses) {
    end += length;
    if (seconds < end) return tilt;
  }
  return undefined;
}
