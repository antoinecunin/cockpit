import { type Day, goTo, steps } from "./day";

/**
 * Une partie en quelques lettres, pour la mettre dans une adresse : le numéro de l'étape, puis une
 * lettre par décision (minuscule ou majuscule selon la réponse), puis la graine de la météo.
 * « 7rcS » : septième étape, panneau solaire, petit robot, rentré sans finir les mesures.
 */
const decisions = [
  ["r", "radio", "panel", "rationed"],
  ["c", "cleaner", "guard", "me"],
  ["s", "stayed", true, false],
  ["p", "pump", "now", "later"],
  ["v", "raid", "leave", "postpone"],
  ["n", "snake", "watch", "chase"],
  ["a", "push", true, false],
  ["b", "tarp", true, false],
  ["l", "call", "now", "evening"],
  ["m", "measured", true, false],
  ["d", "breakfast", "wait", "rations"],
  ["t", "tidied", true, false],
] as const;

const letters = decisions.map(([letter]) => `[${letter}${letter.toUpperCase()}]?`).join("");
const FORMAT = new RegExp(`^(\\d{1,2})(${letters})(?:-(\\d{1,6}))?$`);

/** Les temps de réaction ne voyagent pas : ils restent sur l'appareil qui les a mesurés. */
export function encode(day: Day): string {
  const made = decisions.map(([letter, key, first]) => {
    if (day[key] === undefined) return "";
    return day[key] === first ? letter : letter.toUpperCase();
  });
  return `${steps.indexOf(day.step) + 1}${made.join("")}${day.seed ? `-${day.seed}` : ""}`;
}

/** Rien si l'adresse est abîmée, ou si cette partie ne peut pas exister. */
export function decode(code: string): Day | undefined {
  const [, number, made = "", seed] = FORMAT.exec(code) ?? [];
  const step = steps[Number(number) - 1];
  if (!step) return undefined;
  const day: Day = { step };
  if (seed) day.seed = Number(seed);
  for (const [letter, key, first, second] of decisions) {
    if (made.includes(letter)) Object.assign(day, { [key]: first });
    else if (made.includes(letter.toUpperCase())) Object.assign(day, { [key]: second });
  }
  return encode(goTo(day, step)) === code ? day : undefined;
}
