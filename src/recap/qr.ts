/**
 * QR code (norme ISO 18004) réduit au nécessaire : du texte en octets, correction de niveau M,
 * versions 1 à 6, soit 106 octets. Au-delà, on s'en passe.
 */

/** Pour chaque version : octets de données, octets de correction par bloc, nombre de blocs. */
const versions = [
  [16, 10, 1],
  [28, 16, 1],
  [44, 26, 1],
  [64, 18, 2],
  [86, 24, 2],
  [108, 16, 4],
] as const;

/** Niveau M et masque en damier, déjà protégés par leur code correcteur. */
const FORMAT = 0x5412;

function multiply(a: number, b: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit--) {
    product = (product << 1) ^ ((product >> 7) * 0x11d);
    product ^= ((b >> bit) & 1) * a;
  }
  return product;
}

/** Octets de correction de Reed-Solomon. */
function correction(data: number[], length: number): number[] {
  const divisor = [...Array<number>(length - 1).fill(0), 1];
  let root = 1;
  for (let i = 0; i < length; i++) {
    for (let j = 0; j < length; j++) {
      divisor[j] = multiply(divisor[j] ?? 0, root) ^ (divisor[j + 1] ?? 0);
    }
    root = multiply(root, 2);
  }
  const rest = Array<number>(length).fill(0);
  for (const byte of data) {
    const factor = byte ^ (rest.shift() ?? 0);
    rest.push(0);
    divisor.forEach((d, i) => {
      rest[i] = (rest[i] ?? 0) ^ multiply(d, factor);
    });
  }
  return rest;
}

/** Données puis correction, les blocs entrelacés octet par octet. */
function codewords(bytes: Uint8Array, [capacity, ecLength, blocks]: (typeof versions)[number]) {
  const bits = `0100${bytes.length.toString(2).padStart(8, "0")}${[...bytes]
    .map((b) => b.toString(2).padStart(8, "0"))
    .join("")}0000`;
  const data = (bits.match(/.{8}/g) ?? []).map((b) => Number.parseInt(b, 2));
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);
  const size = capacity / blocks;
  const parts = Array.from({ length: blocks }, (_, i) => data.slice(i * size, (i + 1) * size));
  const interleave = (lists: number[][]) =>
    (lists[0] ?? []).flatMap((_, i) => lists.map((list) => list[i] ?? 0));
  return [...interleave(parts), ...interleave(parts.map((p) => correction(p, ecLength)))];
}

/** Les cases noires du QR code, ligne par ligne. `undefined` si le texte est trop long. */
export function qrCode(text: string): boolean[][] | undefined {
  const bytes = new TextEncoder().encode(text);
  const index = versions.findIndex(([capacity]) => bytes.length <= capacity - 2);
  const version = versions[index];
  if (!version) return undefined;
  const size = 21 + index * 4;
  const grid: (boolean | undefined)[][] = Array.from({ length: size }, () =>
    Array<boolean | undefined>(size).fill(undefined),
  );
  const set = (x: number, y: number, dark: boolean) => {
    const row = grid[y];
    if (row && x >= 0 && x < size) row[x] = dark;
  };

  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  /** Carrés emboîtés : les trois coins, et le repère d'alignement. */
  const target = (cx: number, cy: number, radius: number, light: number[]) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        set(cx + dx, cy + dy, !light.includes(Math.max(Math.abs(dx), Math.abs(dy))));
      }
    }
  };
  if (index > 0) target(size - 7, size - 7, 2, [1]);
  target(3, 3, 4, [2, 4]);
  target(size - 4, 3, 4, [2, 4]);
  target(3, size - 4, 4, [2, 4]);

  for (let i = 0; i < 15; i++) {
    const dark = ((FORMAT >> i) & 1) === 1;
    if (i < 8) {
      set(8, i < 6 ? i : i + 1, dark);
      set(size - 1 - i, 8, dark);
    } else {
      set(i === 8 ? 7 : 14 - i, 8, dark);
      set(8, size - 15 + i, dark);
    }
  }
  set(8, size - 8, true);

  // les données montent et descendent par colonnes de deux, de droite à gauche
  const words = codewords(bytes, version);
  let bit = 0;
  let up = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const y = up ? size - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (grid[y]?.[x] !== undefined) continue;
        const dark = (((words[bit >> 3] ?? 0) >> (7 - (bit & 7))) & 1) === 1;
        set(x, y, dark !== ((x + y) % 2 === 0));
        bit++;
      }
    }
    up = !up;
  }
  return grid.map((row) => row.map(Boolean));
}
