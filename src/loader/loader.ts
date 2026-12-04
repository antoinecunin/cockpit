const loader = document.getElementById("loader");
const feet = loader ? [...loader.querySelectorAll("i")] : [];
/** Le chargement bloque la page par moments : les pas déjà lancés continuent d'avancer. */
const STEP_MS = 45;

/** Avance les traces de pas jusqu'à cette part du chargement, de 0 à 1. */
export function walkTo(share: number): void {
  const reached = feet.slice(0, Math.round(share * feet.length));
  reached
    .filter((foot) => !foot.classList.contains("on"))
    .forEach((foot, i) => {
      foot.style.transitionDelay = `${i * STEP_MS}ms`;
      foot.classList.add("on");
    });
}

/** Le décor recouvre le croquis : on peut le retirer. */
export function hideLoader(): void {
  if (loader) loader.hidden = true;
}

/** Sans décor, le croquis reste en fond. */
export function keepSketch(): void {
  const label = loader?.querySelector("p");
  if (label) label.textContent = "Le décor n'a pas pu s'afficher. La journée se joue quand même.";
}

/** Télécharge un fichier en annonçant la part reçue. */
export async function download(url: string, onShare: (share: number) => void): Promise<Blob> {
  const response = await fetch(url);
  const total = Number(response.headers.get("content-length"));
  if (!response.ok || !response.body) throw new Error(`Téléchargement impossible : ${url}`);
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  const reader = response.body.getReader();
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return new Blob(chunks);
    chunks.push(value);
    received += value.length;
    if (total) onShare(Math.min(1, received / total));
  }
}
