import {
  type BufferGeometry,
  CatmullRomCurve3,
  DodecahedronGeometry,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { groundHeight, seeded } from "./ground";
import { Kind, palette, type World } from "./world";

/** Tube dont le rayon varie : radius(t) est un facteur, t va de 0 à 1 le long de la courbe. */
function taperedTube(
  curve: CatmullRomCurve3,
  segments: number,
  base: number,
  sides: number,
  radius: (t: number) => number,
): BufferGeometry {
  const tube = new TubeGeometry(curve, segments, base, sides, false);
  const p = tube.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / (sides + 1)) / segments;
    const o = curve.getPointAt(Math.min(1, t));
    const k = radius(t);
    p.setXYZ(
      i,
      o.x + (p.getX(i) - o.x) * k,
      o.y + (p.getY(i) - o.y) * k,
      o.z + (p.getZ(i) - o.z) * k,
    );
  }
  tube.computeVertexNormals();
  return tube;
}

/** Arbre mort. `minRadius` évite les branches plus fines qu'un pixel, qui scintilleraient. */
function treeGeometry(random: () => number, height: number, levels: number, minRadius: number) {
  const parts: BufferGeometry[] = [];
  const steps = 7;

  const grow = (from: Vector3, heading: Vector3, length: number, radius: number, level: number) => {
    const points = [from.clone()];
    const dir = heading.clone();
    let tip = from.clone();
    for (let i = 0; i < steps; i++) {
      dir
        .add(new Vector3((random() - 0.5) * 0.5, (random() - 0.35) * 0.28, (random() - 0.5) * 0.5))
        .normalize();
      tip = tip.clone().addScaledVector(dir, length / steps);
      points.push(tip);
    }
    const curve = new CatmullRomCurve3(points);
    const isTrunk = level === levels;
    parts.push(
      taperedTube(curve, steps * 2, radius, 7, (t) => {
        const roots = isTrunk && t < 0.18 ? (0.18 - t) * 3.2 : 0;
        return Math.max(minRadius / radius, 1 - 0.62 * t) + roots;
      }),
    );
    if (level === 0) return;

    const count = isTrunk ? 4 : 2 + Number(random() > 0.45);
    for (let i = 0; i < count; i++) {
      const share = i / (count - 1);
      const t = isTrunk ? 0.5 + 0.5 * share : 0.45 + 0.55 * share;
      const start = curve.getPointAt(t);
      const turn = random() * 6.28;
      const branch = new Vector3(Math.cos(turn), 0.35 + random() * 0.7, Math.sin(turn) * 0.7)
        .normalize()
        .lerp(dir, 0.3)
        .normalize();
      grow(
        start,
        branch,
        length * (0.5 + random() * 0.28),
        Math.max(minRadius, radius * (1 - 0.55 * t) * 0.72),
        level - 1,
      );
    }
  };

  grow(
    new Vector3(),
    new Vector3((random() - 0.5) * 0.4, 1, 0).normalize(),
    height * 0.5,
    height * 0.042,
    levels,
  );
  return mergeGeometries(parts);
}

const trees = [
  { x: -15.5, z: -9, height: 7.6, angle: 0.6, levels: 4 },
  { x: -3.5, z: -21, height: 5.5, angle: 2, levels: 3 },
  { x: 9.5, z: -15, height: 8, angle: 1.1, levels: 4 },
  { x: -25, z: -21, height: 5, angle: 0.4, levels: 3 },
  { x: 24, z: -27, height: 5.5, angle: 3, levels: 3 },
  { x: 16, z: -33, height: 4.6, angle: 3, levels: 3 },
];

/** Tronc mort au premier plan. */
export const STUMP = { x: 0.75, z: 12.2 };

function addStump(world: World): void {
  const stump = world.place(STUMP.x, STUMP.z);
  const branch = (points: [number, number, number][], from: number, to: number) => {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
    world.add(
      stump,
      taperedTube(curve, 18, 1, 9, (t) => from + (to - from) * t),
      palette.wood,
    );
    world.add(
      stump,
      new DodecahedronGeometry(to * 1.02),
      palette.wood,
      curve.getPointAt(1).toArray(),
    );
  };
  branch(
    [
      [0.1, -0.2, 0],
      [0.02, 0.3, 0],
      [0.06, 0.62, 0.02],
      [-0.12, 0.86, 0],
      [-0.42, 0.93, 0.03],
      [-0.78, 0.9, 0],
    ],
    0.15,
    0.05,
  );
  branch(
    [
      [0.05, 0.55, 0],
      [0.2, 0.82, -0.02],
      [0.24, 1.12, 0],
      [0.3, 1.22, 0.02],
    ],
    0.08,
    0.03,
  );
}

/** Sable, arbres morts et pierres. */
export function addNature(world: World): void {
  const random = seeded(11);

  const ground = new PlaneGeometry(720, 560, 400, 300);
  ground.rotateX(-Math.PI / 2);
  ground.translate(0, 0, -160);
  const p = ground.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setY(i, groundHeight(p.getX(i), p.getZ(i)));
  ground.computeVertexNormals();
  world.add(world.scene, ground, palette.sand, [0, 0, 0], [0, 0, 0], Kind.ground);

  for (const t of trees) {
    const minRadius = 0.018 + 0.0013 * Math.hypot(t.x, t.z - 17);
    const tree = world.place(t.x, t.z, t.angle);
    world.add(tree, treeGeometry(random, t.height, t.levels, minRadius), palette.wood);
  }
  addStump(world);

  for (let i = 0; i < 80; i++) {
    const angle = random() * 6.3;
    const r = 9 + random() * 34;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r - 6;
    if (z > 9) continue;
    const stone = world.add(
      world.scene,
      new DodecahedronGeometry(0.08 + random() ** 3 * 0.75),
      random() > 0.5 ? palette.rock : palette.paleRock,
      [x, groundHeight(x, z) + 0.02, z],
      [random() * 3, random() * 3, random()],
    );
    stone.scale.y = 0.6;
  }
}
