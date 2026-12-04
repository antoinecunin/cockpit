/** Mise en forme pour un terminal : couleurs, largeur réelle, retours à la ligne, cadres. */

export const WIDTH = 80;
/** Largeur du texte, marge de deux colonnes de chaque côté. */
export const ROOM = WIDTH - 4;

export type Paint = (text: string) => string;
const style =
  (on: string, off: string): Paint =>
  (text) =>
    text && `\x1b[${on}m${text}\x1b[${off}m`;

export const bold = style("1", "22");
// couleurs lisibles sur fond clair comme sur fond sombre ; le texte courant garde celle du terminal
export const sand = style("38;5;172", "39");
export const sky = style("38;5;32", "39");
export const hot = style("38;5;196", "39");
export const muted = style("38;5;245", "39");
export const asIs: Paint = (text) => text;

// biome-ignore lint/suspicious/noControlCharactersInRegex: ce sont les codes du terminal
const CODES = /\x1b\[[\d;]*m/g;
export const strip = (text: string) => text.replace(CODES, "");

/** Largeur affichée. Le contenu n'utilise que des signes d'une colonne (pas d'emoji). */
export const widthOf = (text: string) => [...strip(text).normalize("NFC")].length;
export const pad = (text: string, width: number) =>
  text + " ".repeat(Math.max(0, width - widthOf(text)));

/** À gauche et à droite de la même ligne. */
export const spread = (left: string, right: string, width = ROOM) =>
  pad(left, width - widthOf(right)) + right;

/** Coupe aux espaces, jamais avant une ponctuation double. Le texte n'a pas encore de couleur. */
export function wrap(text: string, width = ROOM): string[] {
  const lines: string[] = [];
  let line = "";
  // espaces et tirets insécables : certains terminaux ne les dessinent pas tous
  const words = text
    .replace(/[  ]/g, " ")
    .replace(/‑/g, "-")
    .replace(/ (?=[?!:;»])/g, " ")
    .replace(/« /g, "« ");
  for (const word of words.split(/[ \n]+/)) {
    if (line && widthOf(line) + 1 + widthOf(word) > width) {
      lines.push(line);
      line = "";
    }
    line = line ? `${line} ${word}` : word;
  }
  return (line ? [...lines, line] : lines).map((l) => l.replaceAll(" ", " "));
}

/** Lignes en colonnes de largeur fixe ; une cellule trop longue passe à la ligne dans la sienne. */
export function columns(
  rows: readonly (readonly string[])[],
  widths: readonly number[],
  paints: readonly Paint[] = [],
  gap = "  ",
): string[] {
  return rows.flatMap((row) => {
    const cells = row.map((cell, i) => wrap(cell, widths[i]));
    return Array.from({ length: Math.max(...cells.map((c) => c.length)) }, (_, y) =>
      cells
        .map((lines, i) => (paints[i] ?? asIs)(pad(lines[y] ?? "", widths[i] ?? 0)))
        .join(gap)
        .trimEnd(),
    );
  });
}

/** Un cadre ; son titre et sa note sont posés sur le trait du haut. */
export function box(
  lines: readonly string[],
  { width = ROOM, title = "", note = "", paint = sand }: Partial<BoxOptions> = {},
): string[] {
  const inner = width - 4;
  const left = title && `─ ${title} `;
  const right = note && ` ${note} ─`;
  const rule = "─".repeat(Math.max(0, width - 2 - widthOf(left) - widthOf(right)));
  return [
    paint(`╭${left}${rule}${right}╮`),
    ...lines.map((line) => `${paint("│")} ${pad(line, inner)} ${paint("│")}`),
    paint(`╰${"─".repeat(width - 2)}╯`),
  ];
}
interface BoxOptions {
  width: number;
  title: string;
  note: string;
  paint: Paint;
}

/** Des blocs côte à côte, deux par ligne. */
export function pairs(blocks: readonly string[][], width: number): string[] {
  const lines: string[] = [];
  for (let i = 0; i < blocks.length; i += 2) {
    const [left = [], right = []] = blocks.slice(i, i + 2);
    for (let y = 0; y < Math.max(left.length, right.length); y++) {
      lines.push(`${pad(left[y] ?? "", width)}  ${right[y] ?? ""}`.trimEnd());
    }
  }
  return lines;
}
