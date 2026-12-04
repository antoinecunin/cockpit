import type { Step } from "../day/day";

/** Du plus discret au plus bavard. */
export const levels = [
  {
    name: "Discret",
    detail: "Il parle seulement si vous hésitez.",
    onPhone: "Il parle seulement si vous hésitez.",
  },
  { name: "Normal", detail: "Un mot par étape.", onPhone: "Un mot quand il arrive." },
  {
    name: "Bavard",
    detail: "Un mot par étape, et des histoires.",
    onPhone: "Un mot par étape, et des histoires.",
  },
] as const;

export interface Prefs {
  /** Position dans `levels`. */
  level: number;
  silent: boolean;
}

const byDefault: Prefs = { level: 1, silent: false };
const KEY = "gil";

/** Tolère une mémoire vide ou abîmée. */
export function parsePrefs(raw: string | null): Prefs {
  try {
    const { level, silent } = JSON.parse(raw ?? "{}") as Partial<Prefs>;
    return {
      level: level === 0 || level === 1 || level === 2 ? level : byDefault.level,
      silent: silent === true,
    };
  } catch {
    return byDefault;
  }
}

/** La mémoire du navigateur peut être bloquée : les réglages valent alors pour cette visite. */
export function loadPrefs(): Prefs {
  try {
    return parsePrefs(localStorage.getItem(KEY));
  } catch {
    return byDefault;
  }
}

export function savePrefs(prefs: Prefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // tant pis
  }
}

/** L'explorateur est épuisé, ou en pleine tempête : Gil veille, et attend qu'on l'appelle. */
export const isExhausted = (step: Step) =>
  step === "blurred" ||
  step === "shade" ||
  step === "wet" ||
  step === "drink" ||
  step === "storm" ||
  step === "voice";

/** Ce que Gil dit sans qu'on lui demande : proposer son aide, commenter, raconter. */
export type Kind = "help" | "remark" | "story";

const lowestLevel: Record<Kind, number> = { help: 0, remark: 1, story: 2 };

export function maySpeak(kind: Kind, step: Step, prefs: Prefs): boolean {
  return !isExhausted(step) && !prefs.silent && prefs.level >= lowestLevel[kind];
}
