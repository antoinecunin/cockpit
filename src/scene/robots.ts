import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { raid } from "../mission/stock";
import { box, cylinder, Kind, palette, sphere, type World } from "./world";

const QUARTER = Math.PI / 2;

function addWheel(world: World, truck: Group, x: number, side: number): void {
  const wheel = new Group();
  wheel.name = "wheel";
  wheel.position.set(x, 0.4, side * 0.7);
  truck.add(wheel);
  world.add(wheel, cylinder(0.37, 0.37, 0.25, 30), palette.ink, [0, 0, 0], [QUARTER, 0, 0]);
  world.add(wheel, cylinder(0.2, 0.2, 0.28, 20), palette.grey, [0, 0, 0], [QUARTER, 0, 0]);
  world.add(wheel, cylinder(0.07, 0.07, 0.3, 12), palette.ink, [0, 0, 0], [QUARTER, 0, 0]);
  const treads = Array.from({ length: 18 }, (_, i) => {
    const tread = new BoxGeometry(0.07, 0.07, 0.25);
    tread.translate(0, 0.385, 0);
    tread.rotateZ((i / 18) * 2 * Math.PI);
    return tread;
  });
  world.add(wheel, mergeGeometries(treads), palette.ink);

  world.bar(truck, [x, 0.5, side * 0.25], [x, 0.42, side * 0.6], 0.05, palette.grey);
  const spring: [number, number, number] = [x * 0.85, 0.95, side * 0.42];
  world.bar(truck, [x * 0.97, 0.45, side * 0.5], spring, 0.045, palette.orange);
  const fender = new CylinderGeometry(0.5, 0.5, 0.3, 24, 1, true, -QUARTER, Math.PI);
  fender.rotateX(-QUARTER);
  world.add(truck, fender, palette.cream, [x, 0.42, side * 0.7]);
}

/** QrX16 : 4x4 sans conducteur de 2,9 m, avec un plateau et un siège pour ramener l'explorateur. */
export function addTruck(world: World): Group {
  const truck = world.place(0, 0, 0, "truck");
  for (const x of [-0.92, 0.92]) for (const side of [-1, 1]) addWheel(world, truck, x, side);

  // châssis et capot
  world.add(truck, box(2.2, 0.22, 0.7), palette.ink, [0, 0.58, 0]);
  world.add(truck, box(1, 0.34, 0.98, 0.08), palette.cream, [0.8, 0.88, 0]);
  world.add(truck, box(1.02, 0.09, 1, 0.02), palette.orange, [0.8, 0.76, 0]);
  world.add(truck, box(0.36, 0.24, 0.92, 0.06), palette.cream, [1.32, 0.82, 0], [0, 0, -0.2]);
  world.add(truck, box(0.06, 0.16, 0.8, 0.02), palette.ink, [1.52, 0.72, 0]);
  for (const side of [-1, 1]) {
    const light = cylinder(0.085, 0.085, 0.06, 18);
    const at: [number, number, number] = [1.54, 0.88, side * 0.32];
    world.add(truck, light, "#fff1b8", at, [0, 0, QUARTER], Kind.glowing);
  }
  world.bar(truck, [1.62, 0.52, -0.42], [1.62, 0.52, 0.42], 0.04, palette.grey);
  for (const z of [-0.3, 0.3])
    world.bar(truck, [1.1, 0.56, z], [1.62, 0.52, z], 0.03, palette.grey);

  // plateau
  world.add(truck, box(1.45, 0.07, 1.14, 0.02), palette.cream, [-0.74, 0.96, 0]);
  for (const side of [-1, 1]) {
    world.add(truck, box(1.45, 0.2, 0.05, 0.01), palette.teal, [-0.74, 1.1, side * 0.55]);
  }
  world.add(truck, box(0.05, 0.2, 1.14, 0.01), palette.teal, [-1.45, 1.1, 0]);

  // siège, arceau, toit solaire et lidar
  world.add(truck, box(0.42, 0.13, 0.52, 0.05), palette.seat, [0.1, 1.06, 0]);
  world.add(truck, box(0.13, 0.56, 0.5, 0.05), palette.seat, [-0.14, 1.36, 0], [0, 0, 0.16]);
  for (const side of [-1, 1]) {
    world.bar(truck, [0.46, 1, side * 0.46], [0.24, 1.95, side * 0.42], 0.034, palette.ink);
    world.bar(truck, [-0.3, 0.98, side * 0.48], [-0.26, 1.95, side * 0.42], 0.034, palette.ink);
  }
  world.add(truck, box(0.7, 0.06, 1, 0.02), palette.blue, [-0.02, 1.98, 0]);
  for (const z of [-0.25, 0.25]) {
    world.add(truck, box(0.7, 0.07, 0.02, 0.004), palette.cream, [-0.02, 1.985, z]);
  }
  world.add(truck, cylinder(0.08, 0.09, 0.14, 16), palette.ink, [0.2, 2.08, 0]);
  const lidar = cylinder(0.075, 0.075, 0.06, 16);
  world.add(truck, lidar, palette.screen, [0.2, 2.17, 0], [0, 0, 0], Kind.glowing);
  world.bar(truck, [-0.28, 1.98, 0.4], [-0.36, 2.95, 0.42], 0.02, palette.ink);
  world.add(truck, sphere(0.04), palette.red, [-0.36, 2.97, 0.42]);

  // chargement du raid : jerricans de 20 L, caisse et tapis de sol
  for (let i = 0; i < raid.jerrycans; i++) {
    const x = -1.28 + i * 0.21;
    world.add(truck, box(0.17, 0.44, 0.35), palette.water, [x, 1.22, 0.28]);
    world.add(truck, box(0.05, 0.05, 0.2, 0.015), palette.ink, [x, 1.46, 0.28]);
  }
  world.add(truck, box(0.5, 0.4, 0.8, 0.03), palette.orange, [-0.7, 1.2, 0]);
  world.add(truck, box(0.53, 0.07, 0.83, 0.02), palette.ink, [-0.7, 1.34, 0]);
  const mat = cylinder(0.13, 0.13, 0.6, 14);
  world.add(truck, mat, palette.yellow, [-1.18, 1.14, -0.22], [QUARTER, 0, 0]);
  return truck;
}

/** Vipère cornue du désert : 45 cm, à ne pas déranger. */
function snake(world: World): Group {
  const group = new Group();
  const spine = new CatmullRomCurve3(
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return new Vector3(t * 0.42 - 0.21, 0.025, 0.07 * Math.sin(t * 8));
    }),
  );
  world.add(group, new TubeGeometry(spine, 40, 0.022, 8), palette.brown);
  world.add(group, sphere(0.035), palette.brown, spine.getPointAt(1).toArray()).scale.y = 0.6;
  return group;
}

export interface Guard {
  body: Group;
  /** Sa brosse, levée quand il nettoie les panneaux. */
  brush: Group;
  /** Le serpent et le faisceau qui l'éclaire, devant lui. */
  spotted: Group;
}

/** CH2019 : petit robot de garde de 55 cm, qui tourne autour du camp. */
export function addGuard(world: World): Guard {
  const guard = world.place(0, 0, 0, "guard");
  world.add(guard, box(0.55, 0.17, 0.34), palette.cream, [0, 0.23, 0]);
  world.add(guard, box(0.56, 0.05, 0.35, 0.01), palette.orange, [0, 0.17, 0]);
  for (const x of [-0.18, 0.18]) {
    for (const side of [-1, 1]) {
      const wheel = cylinder(0.12, 0.12, 0.1, 18);
      world.add(guard, wheel, palette.ink, [x, 0.12, side * 0.22], [QUARTER, 0, 0]);
    }
  }
  world.add(guard, cylinder(0.09, 0.1, 0.1, 16), palette.ink, [0.1, 0.36, 0]);
  const eye = cylinder(0.092, 0.092, 0.05, 16);
  world.add(guard, eye, palette.screen, [0.1, 0.39, 0], [0, 0, 0], Kind.glowing);
  world.bar(guard, [-0.2, 0.3, 0.1], [-0.22, 0.68, 0.1], 0.014, palette.ink);

  const brush = new Group();
  guard.add(brush);
  world.bar(brush, [0, 0.3, 0], [0, 0.82, 0.5], 0.022, palette.ink);
  const roller = cylinder(0.07, 0.07, 0.42, 14);
  world.add(brush, roller, palette.orange, [0, 0.84, 0.52], [0, 0, QUARTER]);

  const spotted = new Group();
  guard.add(spotted);
  const beam = new Shape();
  beam.moveTo(0.3, 0);
  beam.lineTo(1.75, -0.55);
  beam.absarc(1.9, 0, 0.57, -1.83, 1.83, false);
  beam.lineTo(0.3, 0);
  const light = new ShapeGeometry(beam, 24);
  world.add(spotted, light, "#ffe6a0", [0, 0.03, 0], [-QUARTER, 0, 0], Kind.glowing);
  const viper = snake(world);
  viper.position.set(1.95, 0.03, 0);
  viper.rotation.y = 0.5;
  spotted.add(viper);
  return { body: guard, brush, spotted };
}
