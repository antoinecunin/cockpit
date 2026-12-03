import {
  type BufferGeometry,
  CircleGeometry,
  type Group,
  MathUtils,
  type Mesh,
  type PerspectiveCamera,
  PlaneGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BEACON } from "./camp";
import { groundHeight } from "./ground";
import { Kind, type World } from "./world";

const WALK_SPEED = 1.35; // m/s, l'allure de l'animation
const STEP_LENGTH = 0.72;
const TREAD_GAP = 0.17;
const WHEEL_RADIUS = 0.4;
/** Les traces commencent avant le cadre : il marche depuis un moment. */
const BEFORE = 14;
const SHOT_LENGTH = 6;

interface Shot {
  /** Point de départ de l'explorateur, et sens de la marche (0 : vers la droite de l'image). */
  x: number;
  z: number;
  angle: number;
  /** L'argile est trop dure pour garder une trace. */
  sand: boolean;
  /** Recul de la caméra. Sans lui, elle est déjà placée comme à l'arrivée. */
  distance?: number;
}

const shots: [Shot, Shot, Shot] = [
  // le long des panneaux, en quittant le camp
  { x: 7, z: 0, angle: 0.17, sand: false, distance: 9 },
  { x: 49, z: -2, angle: 0.17, sand: true, distance: 10 },
  { x: BEACON.x - 3.2 - SHOT_LENGTH, z: BEACON.z + 1.9, angle: 0, sand: true },
];

/** Point à `along` mètres devant le départ et `across` mètres vers la caméra. */
function point({ x, z, angle }: Shot, along: number, across: number): Vector3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return new Vector3(x + c * along - s * across, 0, z + s * along + c * across);
}

/** Hauteur du sol tel qu'il est dessiné : des triangles, pas une courbe. */
function drawnHeight(x: number, z: number): number {
  const w = 720 / 400;
  const d = 560 / 300;
  const i = Math.floor(x / w);
  const j = Math.floor(z / d);
  const u = x / w - i;
  const v = z / d - j;
  const h = (a: number, b: number) => groundHeight((i + a) * w, (j + b) * d);
  return u + v < 1
    ? h(0, 0) + u * (h(1, 0) - h(0, 0)) + v * (h(0, 1) - h(0, 0))
    : h(1, 1) + (1 - u) * (h(0, 1) - h(1, 1)) + (1 - v) * (h(1, 0) - h(1, 1));
}

interface Trail {
  mesh: Mesh;
  /** Sommets par mètre parcouru. */
  perMetre: number;
}

/** Suite de marques au sol, dans l'ordre où elles apparaissent. */
function addTrail(world: World, marks: BufferGeometry[], gap: number): Trail {
  for (const mark of marks) {
    const p = mark.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setY(i, drawnHeight(p.getX(i), p.getZ(i)) + 0.025);
    mark.computeVertexNormals();
  }
  const geometry = mergeGeometries(marks);
  const perMark = geometry.getAttribute("position").count / marks.length;
  const mesh = world.add(world.scene, geometry, "#b06a43", [0, 0, 0], [0, 0, 0], Kind.ground);
  mesh.castShadow = false;
  return { mesh, perMetre: perMark / gap };
}

function mark(geometry: BufferGeometry, at: Vector3, angle: number): BufferGeometry {
  const flat = geometry.toNonIndexed();
  flat.rotateX(-Math.PI / 2);
  flat.rotateY(-angle);
  flat.translate(at.x, 0, at.z);
  return flat;
}

function footprints(world: World, shot: Shot, across: number, back: boolean): Trail {
  const count = Math.floor((BEFORE + SHOT_LENGTH) / STEP_LENGTH);
  const marks = Array.from({ length: count }, (_, i) => {
    const boot = new CircleGeometry(1, 12);
    boot.scale(0.16, 0.065, 1);
    const along = i * STEP_LENGTH - BEFORE;
    const foot = i % 2 ? 0.12 : -0.12;
    return mark(boot, point(shot, back ? SHOT_LENGTH - along : along, across + foot), shot.angle);
  });
  return addTrail(world, marks, STEP_LENGTH);
}

function tyreTracks(world: World, shot: Shot, across: number, back: boolean): Trail {
  const count = Math.floor((BEFORE + SHOT_LENGTH) / TREAD_GAP);
  const marks = Array.from({ length: count }, (_, i) => {
    const along = i * TREAD_GAP - BEFORE;
    const at = back ? SHOT_LENGTH - along : along;
    const treads = [-0.7, 0.7].map((wheel) =>
      mark(new PlaneGeometry(0.08, 0.26), point(shot, at, across + wheel), shot.angle),
    );
    return mergeGeometries(treads);
  });
  return addTrail(world, marks, TREAD_GAP);
}

function reveal({ mesh, perMetre }: Trail, metres: number): void {
  const vertices = Math.max(0, Math.floor((metres * perMetre) / 6) * 6);
  mesh.geometry.setDrawRange(0, vertices);
}

/** Écarts entre les deux lignes de marche, pour que les traces du matin restent lisibles. */
const lines = {
  out: { explorer: 0, truck: -1.7, truckAhead: -4.2 },
  back: { explorer: 1, truck: -3.6, truckAhead: 4.2 },
};

export interface Walk {
  /** Place tout le monde à un instant de la marche, de 0 à 1. Renvoie faux si la caméra ne bouge pas. */
  show(progress: number, seconds: number, back: boolean, camera: PerspectiveCamera): boolean;
  /** Laisse au sol les traces de l'arrivée à la balise. */
  arrive(): void;
  hide(): void;
}

export function createWalk(
  world: World,
  explorer: Group,
  truck: Group,
  beacon: Group,
  stand: (object: Group, x: number, z: number, angle: number, slope?: boolean) => void,
): Walk {
  const trails = shots.map((shot) =>
    shot.sand
      ? {
          out: {
            feet: footprints(world, shot, lines.out.explorer, false),
            tyres: tyreTracks(world, shot, lines.out.truck, false),
          },
          back: {
            feet: footprints(world, shot, lines.back.explorer, true),
            tyres: tyreTracks(world, shot, lines.back.truck, true),
          },
        }
      : undefined,
  );
  const all = trails.flatMap((t) =>
    t ? [t.out.feet, t.out.tyres, t.back.feet, t.back.tyres] : [],
  );
  const hide = () => {
    for (const { mesh } of all) mesh.visible = false;
  };
  hide();
  const wheels = truck.children.filter((o) => o.name === "wheel");
  const everything = BEFORE + SHOT_LENGTH;

  return {
    hide,
    arrive() {
      const last = trails[2];
      if (!last) return;
      for (const trail of [last.out.feet, last.out.tyres]) trail.mesh.visible = true;
      reveal(last.out.feet, everything);
      reveal(last.out.tyres, everything + lines.out.truckAhead);
    },
    show(progress, seconds, back, camera) {
      const t = MathUtils.clamp(progress, 0, 0.9999) * shots.length;
      const order = Math.floor(t);
      const index = back ? shots.length - 1 - order : order;
      const shot = shots[index] ?? shots[0];
      const walked = Math.min(SHOT_LENGTH, ((t - order) * seconds * WALK_SPEED) / shots.length);
      const line = back ? lines.back : lines.out;
      const way = back ? -1 : 1;
      const along = back ? SHOT_LENGTH - walked : walked;

      const at = point(shot, along, line.explorer);
      stand(explorer, at.x, at.z, (Math.PI / 2) * way - shot.angle);
      const truckAlong = along + line.truckAhead * way;
      const truckAt = point(shot, truckAlong, line.truck);
      stand(truck, truckAt.x, truckAt.z, -shot.angle + (back ? Math.PI : 0), true);
      for (const wheel of wheels) wheel.rotation.z = -walked / WHEEL_RADIUS;
      beacon.visible = shot.distance === undefined;

      hide();
      const here = trails[index];
      if (here) {
        here.out.feet.mesh.visible = true;
        here.out.tyres.mesh.visible = true;
        reveal(here.out.feet, back ? everything : BEFORE + walked);
        reveal(
          here.out.tyres,
          back ? everything + lines.out.truckAhead : BEFORE + walked + line.truckAhead,
        );
        here.back.feet.mesh.visible = back;
        here.back.tyres.mesh.visible = back;
        reveal(here.back.feet, BEFORE + walked);
        reveal(here.back.tyres, BEFORE + walked + line.truckAhead);
      }

      if (shot.distance === undefined) return false;
      // la caméra suit un peu moins vite que lui : on le voit avancer
      const narrow = camera.aspect < 1.2;
      const follow = SHOT_LENGTH / 2 + (along - SHOT_LENGTH / 2) * 0.6;
      const eye = point(shot, follow + (narrow ? 0 : 1.4), shot.distance * (narrow ? 1.15 : 1));
      const ground = groundHeight(eye.x, eye.z);
      const target = point(shot, follow + (narrow ? 0 : 1.6), 0);
      const floor = groundHeight(target.x, target.z);
      camera.position.set(eye.x, Math.max(ground + 1.5, floor + 1.7), eye.z);
      camera.lookAt(target.x, floor + (narrow ? 1.3 : 1.7), target.z);
      return true;
    },
  };
}
