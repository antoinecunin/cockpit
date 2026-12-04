/**
 * Petite toile en « pixels » : chaque caractère du terminal en montre deux, l'un sur l'autre
 * (▀ : couleur du texte en haut, couleur du fond en bas). Les couleurs sont celles des 256 du terminal.
 */
export class Canvas {
  private readonly pixels: (number | undefined)[];

  constructor(
    readonly width: number,
    /** Pair. */
    readonly height: number,
    /** Lignes ajoutées au-dessus de y = 0. */
    private readonly above = 0,
  ) {
    this.pixels = new Array(width * height).fill(undefined);
  }

  set(x: number, y: number, color: number | undefined): void {
    const row = y + this.above;
    if (color !== undefined && x >= 0 && x < this.width && row >= 0 && row < this.height)
      this.pixels[Math.floor(row) * this.width + Math.floor(x)] = color;
  }

  /** Un dessin en lettres : `colors` dit la couleur de chacune. Le reste est transparent. */
  draw(x: number, y: number, rows: readonly string[], colors: Record<string, number>): void {
    rows.forEach((row, dy) => {
      [...row].forEach((letter, dx) => {
        this.set(x + dx, y + dy, colors[letter]);
      });
    });
  }

  lines(): string[] {
    return Array.from({ length: this.height / 2 }, (_, row) => {
      let out = "";
      let current = "";
      const paint = (codes: string, char: string) => {
        if (codes !== current) out += `\x1b[0${codes}m`;
        current = codes;
        out += char;
      };
      for (let x = 0; x < this.width; x++) {
        const top = this.pixels[row * 2 * this.width + x];
        const bottom = this.pixels[(row * 2 + 1) * this.width + x];
        if (top === undefined && bottom === undefined) paint("", " ");
        else if (bottom === undefined) paint(`;38;5;${top}`, "▀");
        else if (top === undefined) paint(`;38;5;${bottom}`, "▄");
        else if (top === bottom) paint(`;38;5;${top}`, "█");
        else paint(`;38;5;${top};48;5;${bottom}`, "▀");
      }
      paint("", "");
      return out.trimEnd();
    });
  }
}

/** Alphabet de cinq pixels de haut, deux de plus pour l'accent. */
const glyphs: Record<string, string> = {
  A: ".##. #..# #### #..# #..#",
  B: "###. #..# ###. #..# ###.",
  C: ".### #... #... #... .###",
  D: "###. #..# #..# #..# ###.",
  E: "#### #... ###. #... ####",
  G: ".### #... #.## #..# .###",
  H: "#..# #..# #### #..# #..#",
  I: "# # # # #",
  K: "#..# #.#. ##.. #.#. #..#",
  L: "#... #... #... #... ####",
  M: "#...# ##.## #.#.# #...# #...#",
  N: "#..# ##.# #.## #..# #..#",
  O: ".##. #..# #..# #..# .##.",
  P: "###. #..# ###. #... #...",
  R: "###. #..# ###. #.#. #..#",
  S: ".### #... .##. ...# ###.",
  T: "##### ..#.. ..#.. ..#.. ..#..",
  U: "#..# #..# #..# #..# .##.",
  V: "#...# #...# .#.#. .#.#. ..#..",
  Z: "#### ...# .##. #... ####",
  "-": ".. .. ## .. ..",
  "'": "# # . . .",
  " ": ".. .. .. .. ..",
};
const accents: Record<string, string> = {
  "̀": ".#.. ..#.",
  "́": "..#. .#..",
  "̂": ".##. #..#",
};
export const LETTER_HEIGHT = 7;

/** Écrit en grand. Rend la place prise en largeur. */
export function write(
  canvas: Canvas,
  x: number,
  y: number,
  text: string,
  color: number,
  scale = 1,
): number {
  let left = x;
  const stamp = (rows: string, top: number) =>
    rows.split(" ").forEach((row, dy) => {
      [...row].forEach((pixel, dx) => {
        for (let i = 0; i < scale * scale; i++)
          if (pixel === "#")
            canvas.set(
              left + dx * scale + (i % scale),
              top + dy * scale + Math.floor(i / scale),
              color,
            );
      });
    });
  for (const letter of text.toUpperCase().replace("‑", "-")) {
    const [base = "", accent = ""] = letter.normalize("NFD");
    const shape = glyphs[base];
    if (!shape) throw new Error(`Pas de grande lettre pour « ${letter} ».`);
    stamp(shape, y + 2 * scale);
    if (accent) stamp(accents[accent] ?? "", y);
    left += (shape.indexOf(" ") + 1) * scale;
  }
  return left - x - scale;
}
