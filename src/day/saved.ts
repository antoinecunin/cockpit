import { type Day, firstDay, steps } from "./day";

const KEY = "journee";

/** La partie en cours dans cet onglet : recharger la page ne l'efface pas. */
export function savedDay(): Day {
  const first = firstDay();
  try {
    const day = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Day | null;
    // une autre graine dans l'adresse demande une autre partie
    const same = !first.seed || first.seed === day?.seed;
    return day && steps.includes(day.step) && same ? day : first;
  } catch {
    return first;
  }
}

export function saveDay(day: Day): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(day));
  } catch {
    // mémoire du navigateur bloquée : la partie se joue quand même
  }
}
