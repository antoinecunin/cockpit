import { Vector3 } from "three";

export type Point = [x: number, y: number];

/** Les 26 directions d'un cube : faces, arêtes et coins. */
export const directions = [-1, 0, 1]
  .flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => new Vector3(x, y, z))))
  .filter((d) => d.lengthSq() > 0)
  .map((d) => d.normalize());

const turn = ([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point) =>
  (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

/** Élastique tendu autour des points (enveloppe convexe). */
export function hull(points: Point[]): Point[] {
  const sorted = points.toSorted(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const side = (ordered: Point[]) => {
    const line: Point[] = [];
    for (const p of ordered) {
      for (;;) {
        const a = line.at(-2);
        const b = line.at(-1);
        if (!a || !b || turn(a, b, p) > 0) break;
        line.pop();
      }
      line.push(p);
    }
    return line.slice(0, -1);
  };
  return [...side(sorted), ...side(sorted.toReversed())];
}
