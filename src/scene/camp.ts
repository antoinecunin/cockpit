import {
  BufferGeometry,
  CatmullRomCurve3,
  DodecahedronGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LineCurve3,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { food, solar, water } from "../mission/stock";
import { groundHeight } from "./ground";
import { box, cylinder, Kind, palette, sphere, type World } from "./world";

/** Lampe de la tente, qui éclaire le sol la nuit. */
export const LAMP = new Vector3(-7, 0.9, -2.8);
/** Balise météo, loin du camp. */
export const BEACON = { x: 34, z: -39 };
/** Rocher près de la balise. */
export const BEACON_ROCK = { x: BEACON.x - 1.9, z: BEACON.z + 6.6 };

type Point = [x: number, y: number, z: number];

/** Tente dôme de 5 m de large et 2,35 m de haut. */
function addTent(world: World): void {
  const tent = world.place(-8.2, -5.2, 0.5, "tent");
  const sides = 8;
  const rows = 6;
  const point = (side: number, t: number): Point => {
    const angle = (side / sides) * 2 * Math.PI;
    const r = 2.5 * Math.max(0, Math.cos((t * Math.PI) / 2)) ** 0.8;
    return [Math.cos(angle) * r, 2.35 * Math.sin((t * Math.PI) / 2), Math.sin(angle) * r];
  };

  const vertices: number[] = [];
  for (let i = 0; i < sides; i++) {
    for (let j = 0; j < rows; j++) {
      const a = point(i, j / rows);
      const b = point(i + 1, j / rows);
      const c = point(i, (j + 1) / rows);
      const d = point(i + 1, (j + 1) / rows);
      vertices.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
  }
  const canvas = new BufferGeometry();
  canvas.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  canvas.computeVertexNormals();
  world.add(tent, canvas, palette.cream);

  for (let i = 0; i < sides; i++) {
    const pole = new CatmullRomCurve3(
      [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => new Vector3(...point(i, t)).multiplyScalar(1.012)),
    );
    world.add(tent, new TubeGeometry(pole, 16, 0.05, 6), i % 2 ? palette.orange : palette.ink);
  }

  const arch = (half: number, shoulder: number, top: number) => {
    const shape = new Shape();
    shape.moveTo(-half, 0);
    shape.lineTo(-half * 0.81, shoulder);
    shape.quadraticCurveTo(0, top, half * 0.81, shoulder);
    shape.lineTo(half, 0);
    return shape;
  };
  const porch = new ExtrudeGeometry(arch(0.62, 0.95, 1.75), { depth: 0.5, bevelEnabled: false });
  world.add(tent, porch, palette.orange, [0, 0, 2]);
  const door = new ShapeGeometry(arch(0.46, 0.85, 1.45));
  world.add(tent, door, palette.yellow, [0, 0, 2.52], [0, 0, 0], Kind.glowing);

  for (let i = 0; i < sides; i++) {
    const angle = ((i + 0.5) / sides) * 2 * Math.PI;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    if (z > 0.8) continue; // pas de corde devant la porte
    const rope = new LineCurve3(
      new Vector3(x * 2.1, 1.1, z * 2.1),
      new Vector3(x * 3.6, 0, z * 3.6),
    );
    world.add(tent, new TubeGeometry(rope, 1, 0.018, 5), palette.ink);
  }
}

type Flutter = (wind: number, gust: number) => void;

/** Le drapeau montre le vent. Renvoie de quoi le faire battre. */
function addFlag(world: World): Flutter {
  const flag = world.place(-11.8, -7.4, 0.2);
  world.add(flag, cylinder(0.035, 0.05, 5.2, 8), palette.ink, [0, 2.6, 0]);
  const cloth = new PlaneGeometry(1.3, 0.72, 12, 2);
  const p = cloth.getAttribute("position");
  const flat = p.clone();
  let shown = Number.NaN;
  const flutter: Flutter = (wind, gust) => {
    if (wind === 0 && shown === 0) return;
    shown = wind;
    for (let i = 0; i < p.count; i++) {
      const x = flat.getX(i) + 0.65;
      p.setZ(i, (0.13 + 0.04 * wind) * Math.sin(x * (5 + 2 * wind) - gust * 14) * x);
      p.setY(i, flat.getY(i) - 0.1 * (1 - wind) * x * x);
    }
    p.needsUpdate = true;
    cloth.computeVertexNormals();
  };
  flutter(0, 0);
  world.add(flag, cloth, palette.red, [0.68, 4.75, 0]);
  return flutter;
}

/** Antenne satellite plate, qui relie le camp au QG. */
function addAntenna(world: World): void {
  const antenna = world.place(3, -6.8, -0.2, "antenna");
  world.add(antenna, box(0.62, 0.05, 0.42, 0.01), palette.cream, [0, 0.75, 0], [0.55, 0, 0]);
  world.bar(antenna, [0, 0, 0], [0, 0.75, 0], 0.03, palette.ink);
  for (const a of [0, 2.1, 4.2]) {
    const foot: Point = [Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35];
    world.bar(antenna, [0, 0.35, 0], foot, 0.022, palette.ink);
  }
}

/** Panneaux de 1,72 × 1,13 m. */
/** Sable poussé par le vent, accumulé vers le bas d'un panneau. */
function dust(variant: number): PlaneGeometry {
  const layer = new PlaneGeometry(1.7, 0.8, 14, 1);
  const p = layer.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) p.setY(i, 0.22 + 0.16 * Math.sin(p.getX(i) * 3.1 + variant * 2));
  }
  layer.rotateX(-Math.PI / 2);
  layer.translate(0, 0.045, 0.15);
  return layer;
}

/** Panneaux solaires. Renvoie le sable qui les couvre, pour pouvoir l'enlever. */
function addSolarPanels(world: World): Group[] {
  const sand: Group[] = [];
  const field = world.place(4.5, -4.6, -0.12, "panels");
  for (let i = 0; i < solar.panels; i++) {
    const panel = new Group();
    panel.position.set((i % 2) * 1.85, 0, -Math.floor(i / 2) * 2);
    field.add(panel);
    world.add(panel, box(1.72, 0.05, 1.13, 0.01), palette.blue, [0, 0.72, 0], [0.5, 0, 0]);
    for (let k = -2; k <= 2; k++) {
      const line = box(0.03, 0.06, 1.13, 0.004);
      world.add(panel, line, palette.cream, [k * 0.287, 0.725, 0], [0.5, 0, 0]);
    }
    world.add(panel, box(1.72, 0.06, 0.03, 0.004), palette.cream, [0, 0.725, 0], [0.5, 0, 0]);
    for (const x of [-0.6, 0.6]) {
      world.bar(panel, [x, 0, -0.42], [x, 0.95, -0.42], 0.03, palette.ink);
      world.bar(panel, [x, 0, 0.4], [x, 0.48, 0.4], 0.03, palette.ink);
    }
    const layer = new Group();
    layer.position.y = 0.72;
    layer.rotation.x = 0.5;
    panel.add(layer);
    world.add(layer, dust(i), palette.sand);
    sand.push(layer);
  }
  return sand;
}

/** Toile d'ombrage : l'eau et les vivres restent à l'ombre. */
function addTarp(world: World): void {
  const tarp = world.place(-2.7, -7.2, 0.08);
  const backLeft: Point = [-2.2, 2.3, -1.5];
  const backRight: Point = [2.2, 2.5, -1.5];
  const frontLeft: Point = [-2.2, 1.95, 1.5];
  const frontRight: Point = [2.2, 2.1, 1.5];

  const cloth = new PlaneGeometry(1, 1, 24, 16);
  const p = cloth.getAttribute("position");
  const left = new Vector3();
  const right = new Vector3();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5;
    const v = p.getY(i) + 0.5;
    left.set(...backLeft).lerp(new Vector3(...frontLeft), v);
    right.set(...backRight).lerp(new Vector3(...frontRight), v);
    const at = left.lerp(right, u);
    const sag = 0.3 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    p.setXYZ(i, at.x, at.y - sag, at.z);
  }
  cloth.computeVertexNormals();
  world.add(tarp, cloth, palette.orange);
  for (const [x, y, z] of [backLeft, backRight, frontLeft, frontRight]) {
    world.bar(tarp, [x, 0, z], [x, y + 0.08, z], 0.035, palette.ink);
  }
}

/** Cuves de 1 000 L, remplies à leur vrai niveau. */
/** Réservoirs d'eau. Renvoie la flaque et le filet d'eau du robinet qui fuit. */
function addWaterTanks(world: World): Group {
  const leak = new Group();
  for (let i = 0; i < water.tanks; i++) {
    const tank = world.place(-3.3 + i * 1.4, -7.7, 0.08, "tank");
    const level = Math.max(0, Math.min(1, water.left / water.litresPerTank - i));
    world.add(tank, box(1.2, 0.14, 1, 0.01), palette.brown, [0, 0.07, 0]);
    world.add(tank, box(1.12, 1, 0.92, 0.05), palette.cream, [0, 0.65, 0]);
    if (level > 0.02) {
      const content = box(1.14, 0.98 * level, 0.94, 0.04);
      world.add(tank, content, palette.water, [0, 0.16 + 0.49 * level, 0]);
    }
    for (const x of [-0.59, -0.2, 0.2, 0.59]) {
      world.add(tank, box(0.04, 1.04, 0.03, 0.005), palette.grey, [x, 0.66, 0.5]);
    }
    for (const y of [0.45, 0.8, 1.15]) {
      world.add(tank, box(1.2, 0.04, 0.03, 0.005), palette.grey, [0, y, 0.505]);
    }
    world.add(tank, cylinder(0.12, 0.12, 0.08, 16), palette.ink, [0, 1.18, 0]);
    const tap = cylinder(0.05, 0.05, 0.12, 12);
    world.add(tank, tap, palette.red, [0, 0.26, 0.55], [Math.PI / 2, 0, 0]);
    if (i === water.tanks - 1) {
      tank.add(leak);
      world.add(leak, cylinder(0.018, 0.012, 0.24, 8), palette.water, [0, 0.13, 0.62]);
      const puddle = cylinder(0.85, 0.85, 0.012, 28);
      world.add(leak, puddle, palette.water, [0.1, 0.02, 1.5]).scale.z = 1.1;
    }
  }
  return leak;
}

/** Caisses de 80 × 40 × 40 cm, empilées par trois. */
function addFoodCrates(world: World): void {
  for (let i = 0; i < food.cratesLeft; i++) {
    const secondPile = i >= 3;
    const x = -4.85 + (i % 2) * 0.06 + (secondPile ? 0.86 : 0);
    const crate = world.place(x, -5.55 + (secondPile ? 0.1 : 0), 0.08);
    crate.position.y += (i % 3) * 0.41;
    const color = i % 2 ? palette.orange : palette.teal;
    world.add(crate, box(0.8, 0.4, 0.42, 0.03), color, [0, 0.2, 0]);
    world.add(crate, box(0.83, 0.07, 0.45, 0.02), palette.ink, [0, 0.34, 0]);
    world.add(crate, box(0.12, 0.08, 0.03, 0.01), palette.cream, [0, 0.2, 0.215]);
  }
}

/** Balise météo : boîtier, petit panneau solaire et anémomètre. */
export function addBeacon(world: World): Group {
  const beacon = world.place(BEACON.x, BEACON.z, -0.3, "station");
  for (const a of [0.5, 2.6, 4.7]) {
    const foot: Point = [Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75];
    world.bar(beacon, [0, 1.2, 0], foot, 0.032, palette.ink);
  }
  world.bar(beacon, [0, 0.9, 0], [0, 3, 0], 0.04, palette.grey);
  world.add(beacon, box(0.4, 0.5, 0.22, 0.03), palette.cream, [0, 1.45, 0.1]);
  world.add(beacon, box(0.12, 0.12, 0.04, 0.01), palette.red, [0.08, 1.55, 0.22]);
  world.add(beacon, box(0.62, 0.04, 0.42, 0.01), palette.blue, [0, 2.1, 0.2], [0.6, 0, 0]);
  world.bar(beacon, [-0.35, 2.85, 0], [0.35, 2.85, 0], 0.022, palette.ink);
  world.add(beacon, sphere(0.08), palette.orange, [-0.35, 2.92, 0]);
  world.add(beacon, sphere(0.08), palette.cream, [0.35, 2.92, 0]);

  const { x, z } = BEACON_ROCK;
  const rock = new DodecahedronGeometry(0.42);
  const at: Point = [x, groundHeight(x, z) + 0.1, z];
  world.add(world.scene, rock, palette.rock, at, [0.3, 0.5, 0.1]).scale.set(1.3, 0.75, 1);
  return beacon;
}

export function addCamp(world: World): { dust: Group[]; leak: Group; flutter: Flutter } {
  addTent(world);
  const flutter = addFlag(world);
  addAntenna(world);
  const dust = addSolarPanels(world);
  addTarp(world);
  const leak = addWaterTanks(world);
  addFoodCrates(world);
  return { dust, leak, flutter };
}
