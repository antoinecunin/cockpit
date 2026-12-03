import type { Board, Case, CaseImage } from "./board";
import gilUrl from "./cases/gil.svg?url";
import { qrCode } from "./qr";

const INK = "#1b1a2e";
const PAPER = "#f7eed9";
const SUN = "#ffd63d";
const HOT = "#c93d20";
const MARGIN = 30;
const GUTTER = 20;
const HEADER = 138;
const CASE_HEIGHT = 384;
/** Décalage des bords de case : les gouttières penchent, comme dans un album. */
const SLANT = 14;

const images = import.meta.glob<string>("./cases/*.webp", {
  query: "?url",
  import: "default",
  eager: true,
});

async function load(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** Sans réseau, la case garde son texte sur un aplat. */
const caseImage = (name: CaseImage) =>
  load(images[`./cases/${name}.webp`] ?? "").catch(() => undefined);

type Point = [x: number, y: number];

class Pen {
  constructor(readonly ctx: CanvasRenderingContext2D) {}

  font(size: number, weight = 500) {
    this.ctx.font = `${weight} ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  }

  path(points: Point[]) {
    this.ctx.beginPath();
    for (const [x, y] of points) this.ctx.lineTo(x, y);
    this.ctx.closePath();
  }

  box(x: number, y: number, width: number, height: number, fill: string, line = 4) {
    const { ctx } = this;
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.strokeRect(x, y, width, height);
  }

  /** Coupe aux espaces ordinaires : les espaces insécables restent collées. */
  wrap(text: string, width: number): string[] {
    const lines: string[] = [];
    for (const word of text.split(" ")) {
      const last = lines.at(-1);
      const longer = `${last} ${word}`;
      if (last !== undefined && this.ctx.measureText(longer).width <= width) {
        lines[lines.length - 1] = longer;
      } else lines.push(word);
    }
    return lines;
  }

  /** Même nombre de lignes, mais de longueurs proches : pas de mot seul à la fin. */
  balance(text: string, width: number): string[] {
    let best = this.wrap(text, width);
    for (let w = width; w > width / 2; w -= 12) {
      const tighter = this.wrap(text, w);
      if (tighter.length > best.length) break;
      best = tighter;
    }
    return best;
  }

  lines(lines: string[], x: number, y: number, height: number, color = INK) {
    this.ctx.fillStyle = color;
    lines.forEach((line, i) => {
      this.ctx.fillText(line, x, y + i * height);
    });
  }

  widest(lines: string[]): number {
    return Math.max(...lines.map((line) => this.ctx.measureText(line).width));
  }
}

/** Une case : image, bruit, récitatif en haut, phrase en bas. */
function drawCase(pen: Pen, shape: Point[], content: Case, image?: HTMLImageElement) {
  const { ctx } = pen;
  const [topLeft, topRight, bottomRight, bottomLeft] = shape as [Point, Point, Point, Point];
  const left = Math.min(topLeft[0], bottomLeft[0]);
  const right = Math.max(topRight[0], bottomRight[0]);
  const top = topLeft[1];
  const height = bottomLeft[1] - top;

  ctx.save();
  pen.path(shape);
  ctx.clip();
  ctx.fillStyle = "#f1b878";
  ctx.fillRect(left, top, right - left, height);
  if (image) {
    const scale = Math.max((right - left) / image.width, height / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.drawImage(image, (left + right - w) / 2, top + (height - h) / 2, w, h);
  }
  ctx.restore();
  pen.path(shape);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineJoin = "miter";
  ctx.stroke();

  // l'heure et le titre, accrochés au coin
  const x = topLeft[0] - 5;
  const y = top - 6;
  pen.font(31, 700);
  const hourWidth = ctx.measureText(content.hour).width + 24;
  const room = Math.min(topRight[0], bottomRight[0]) - x - hourWidth - 34;
  const title = pen.wrap(content.title, room);
  const titleHeight = title.length * 33 + 14;
  pen.box(x, y, hourWidth, titleHeight, INK);
  pen.lines([content.hour], x + 12, y + 34, 33, SUN);
  pen.box(x + hourWidth, y, pen.widest(title) + 24, titleHeight, PAPER);
  pen.lines(title, x + hourWidth + 12, y + 34, 33);

  pen.font(28, 500);
  const inner = Math.min(topRight[0], bottomRight[0]) - Math.max(topLeft[0], bottomLeft[0]);
  const text = pen.balance(content.text, inner - 50);
  const width = pen.widest(text) + 26;
  const boxHeight = text.length * 31 + 16;
  const textX = bottomRight[0] - width + 5;
  const textY = bottomRight[1] - boxHeight + 6;
  pen.box(textX, textY, width, boxHeight, "#fff");
  pen.lines(text, textX + 13, textY + 33, 31);

  if (content.sound) {
    ctx.save();
    ctx.translate(left + (right - left) * content.sound.x, top + height * content.sound.y);
    ctx.rotate(-0.16);
    pen.font(68, 700);
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 16;
    ctx.strokeText(content.sound.text, 0, 0);
    ctx.fillStyle = SUN;
    ctx.fillText(content.sound.text, 0, 0);
    ctx.restore();
  }
}

/** Les cases d'un rang, séparées par des gouttières penchées. */
function rowShapes(row: Case[], y: number, width: number, tilt: number): Point[][] {
  const bottom = y + CASE_HEIGHT;
  const weights = row.map((c) => (c.wide ? 1.35 : 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const free = width - GUTTER * (row.length - 1);
  let x = MARGIN;
  return row.map((_, i) => {
    const w = (free * (weights[i] ?? 1)) / total;
    const lean = (edge: number) => (edge % 2 ? 1 : -1) * tilt * SLANT;
    const before = i === 0 ? 0 : lean(i);
    const after = i === row.length - 1 ? 0 : lean(i + 1);
    const shape: Point[] = [
      [x + before, y],
      [x + w + after, y],
      [x + w - after, bottom],
      [x - before, bottom],
    ];
    x += w + GUTTER;
    return shape;
  });
}

function drawQr(pen: Pen, grid: boolean[][], x: number, y: number, size: number) {
  const { ctx } = pen;
  pen.box(x, y, size, size, "#fff");
  // quatre modules blancs autour, comme le veut la norme
  const module = size / (grid.length + 8);
  ctx.fillStyle = "#000";
  grid.forEach((row, j) => {
    row.forEach((dark, i) => {
      if (dark)
        ctx.fillRect(x + (i + 4) * module, y + (j + 4) * module, module + 0.3, module + 0.3);
    });
  });
}

export interface DrawOptions {
  /** Sur un écran étroit, les cases se lisent l'une sous l'autre. */
  narrow: boolean;
  /** Adresse du site, pour le QR code. */
  url: string | undefined;
}

/** Dessine la planche. Tout se passe dans le navigateur. */
export async function drawBoard(board: Board, options: DrawOptions): Promise<Blob> {
  const { narrow, url } = options;
  const [gil, ...pictures] = await Promise.all([
    load(gilUrl).catch(() => undefined),
    ...board.cases.map((c) => caseImage(c.image)),
    ...[500, 600, 700].map((weight) =>
      document.fonts.load(`${weight} 30px "Barlow Condensed"`).then(() => undefined),
    ),
  ]);

  const count = board.cases.length;
  // deux rangs : avec le lendemain, la planche s'élargit et garde sa hauteur
  const width = narrow ? 620 : count > 6 ? 2120 : 1640;
  const inner = width - MARGIN * 2;
  const rows: Case[][] = narrow
    ? board.cases.map((c) => [c])
    : [board.cases.slice(0, Math.floor(count / 2)), board.cases.slice(Math.floor(count / 2))];
  const grid = url === undefined ? undefined : qrCode(url);
  const header = narrow ? 262 : HEADER;
  const footerTop = header + rows.length * (CASE_HEIGHT + GUTTER) + 4;
  const qrSize = 190;
  const columns = board.figures.length > 2 ? 2 : 1;
  const figuresWidth = narrow ? inner : columns * 300;
  const nextWidth = narrow ? inner : inner - figuresWidth - GUTTER - (grid ? qrSize + GUTTER : 0);

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Dessin indisponible");
  const pen = new Pen(ctx);
  // la hauteur de la planche dépend de ce qu'il raconte à la fin
  pen.font(34, 500);
  const next = pen.balance(board.next.text, nextWidth - 40);
  const nextHeight = Math.max(190, 80 + next.length * 38);
  const footer = narrow ? nextHeight + (grid ? 420 : 210) : nextHeight;
  const height = footerTop + footer + (narrow ? 98 : 56);

  const scale = narrow ? 1.8 : 1.6;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);

  // en-tête
  pen.font(72, 700);
  const titleWidth = ctx.measureText(board.title).width;
  if (titleWidth > inner) pen.font((72 * inner) / titleWidth, 700);
  pen.lines([board.title], MARGIN, 76, 0);
  pen.font(28, 500);
  pen.lines([board.subtitle], MARGIN, 114, 0);

  // cases
  let index = 0;
  rows.forEach((row, r) => {
    const y = header + r * (CASE_HEIGHT + GUTTER);
    const shapes = rowShapes(row, y, inner, r % 2 ? -1 : 1);
    row.forEach((content, i) => {
      drawCase(pen, shapes[i] ?? [], content, pictures[index++]);
    });
  });

  // Gil, perché sur le bord de la première rangée
  const gilSize = 128;
  const gilX = width - MARGIN - gilSize - 10;
  if (gil) {
    // retourné vers sa bulle
    ctx.save();
    ctx.translate(gilX + gilSize, header - gilSize * 0.738 - 3);
    ctx.scale(-1, 1);
    ctx.drawImage(gil, 0, 0, gilSize, gilSize * 0.8);
    ctx.restore();
  }
  pen.font(28, 600);
  const said = ctx.measureText(board.gil).width + 32;
  const bubbleX = gilX - said - 22;
  const bubbleY = header - (narrow ? 116 : 112);
  ctx.beginPath();
  ctx.roundRect(bubbleX, bubbleY, said, 48, 20);
  ctx.lineWidth = 8;
  ctx.stroke();
  // la pointe, vers le bec
  ctx.moveTo(gilX - 34, bubbleY + 14);
  ctx.lineTo(gilX - 2, bubbleY + 40);
  ctx.lineTo(gilX - 40, bubbleY + 36);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.fill();
  pen.lines([board.gil], bubbleX + 16, bubbleY + 34, 0);

  // pied : le lendemain, les chiffres, le QR code
  pen.box(MARGIN, footerTop, nextWidth, nextHeight, SUN, 7);
  pen.font(42, 700);
  pen.lines([board.next.title], MARGIN + 20, footerTop + 50, 0);
  pen.font(34, 500);
  pen.lines(next, MARGIN + 20, footerTop + 94, 38);

  const figuresX = narrow ? MARGIN : MARGIN + nextWidth + GUTTER;
  const figuresY = narrow ? footerTop + nextHeight + GUTTER : footerTop;
  const figuresHeight = narrow ? 190 : footer;
  const cellWidth = figuresWidth / columns;
  const cellHeight = figuresHeight / Math.ceil(board.figures.length / columns);
  board.figures.forEach(({ value, label }, i) => {
    const x = figuresX + (i % columns) * cellWidth;
    const y = figuresY + Math.floor(i / columns) * cellHeight;
    pen.box(x, y, cellWidth, cellHeight, "#fff");
    pen.font(44, 700);
    pen.lines([value], x + 16, y + 46, 0, i === 0 ? HOT : INK);
    pen.font(26, 500);
    pen.lines([label], x + 16, y + 78, 0);
  });
  ctx.lineWidth = 7;
  ctx.strokeRect(figuresX, figuresY, figuresWidth, figuresHeight);

  if (grid) {
    const qrX = narrow ? MARGIN : width - MARGIN - qrSize;
    const qrY = narrow ? figuresY + figuresHeight + GUTTER : footerTop;
    drawQr(pen, grid, qrX, qrY, qrSize);
    if (narrow) {
      pen.font(42, 700);
      pen.lines(["Et vous,", "qu'auriez-vous fait\u00a0?"], qrX + qrSize + 24, qrY + 80, 46);
    }
  }

  pen.font(24, 500);
  const note = pen.balance(board.note, inner);
  pen.lines(note, MARGIN, height - 22 - (note.length - 1) * 28, 28);
  if (grid && !narrow) {
    ctx.textAlign = "right";
    pen.font(26, 700);
    pen.lines(["Et vous, qu'auriez-vous fait\u00a0?"], width - MARGIN, height - 22, 0);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Image indisponible"));
    }, "image/png");
  });
}
