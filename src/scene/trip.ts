import {
  BufferGeometry,
  CatmullRomCurve3,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  type Mesh,
  type Object3D,
  type PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { raidBackpack } from "./explorer";
import { drawnHeight, groundHeight } from "./ground";
import { addTrail, bootprint, FOOT_SIDE, mark, STEP_LENGTH, TREAD_GAP, type Trail } from "./walk";
import { cylinder, Kind, palette, type World } from "./world";

/** Le voyage : un couloir entre deux dunes, d'où le camp ne se voit pas. */
export const TRIP = { x: -38, z: -64 };
/** Le 4x4 garé en travers du vent, l'avant vers nous. Le vent vient de la gauche (des x négatifs). */
export const PARKED = { x: TRIP.x - 1, z: TRIP.z, angle: -Math.PI / 2 };
/** Assis contre la roue avant, du côté protégé. */
export const SEATED = { x: PARKED.x + 1.16, z: PARKED.z + 0.92, angle: 1.3 };
/** Sous l'abri, la bâche passe entre la roue et son dos. */
export const SEATED_INSIDE = { ...SEATED, x: SEATED.x + 0.1 };
/** Où Gil peut se poser : un rocher au bord du chemin (40 cm), puis le sable à l'abri, près des pieds. */
export const TREK_ROCK = { x: -35.2, z: -53.4 };
export const STORM_PERCH = { x: PARKED.x + 2.35, z: PARKED.z + 0.15 };
export const SHELTER_PERCH = { x: PARKED.x + 2.35, z: PARKED.z + 1.3 };
/** La petite lampe, sous la bâche. */
export const LANTERN = new Vector3(PARKED.x + 2.05, 0, PARKED.z + 0.85);
LANTERN.y = drawnHeight(LANTERN.x, LANTERN.z) + 0.15;
/** Longueur de la bâche, le long du 4x4. */
const BACK = -0.5;
const FRONT = 1.75;

type Stand = (object: Group, x: number, z: number, angle: number, slope?: boolean) => void;

/** Chemin parcouru, du plus ancien au plus récent. */
const path = new CatmullRomCurve3(
  [
    [-24, -30],
    [-29, -40],
    [-36, -48],
    [-38, -57],
    [-36.5, -66],
  ].map(([x = 0, z = 0]) => new Vector3(x, 0, z)),
);
const length = path.getLength();

/** Point du chemin, décalé de `across` mètres vers la droite, et direction de la marche. */
function onPath(metres: number, across = 0): { x: number; z: number; angle: number } {
  const u = Math.min(1, metres / length);
  const p = path.getPointAt(u);
  const t = path.getTangentAt(u);
  return { x: p.x - t.z * across, z: p.z + t.x * across, angle: Math.atan2(t.z, t.x) };
}
const TRUCK_SIDE = -2.4;
const walker = onPath(length - 5);
const follower = onPath(length - 7, TRUCK_SIDE);
export const TREK = {
  explorer: { x: walker.x, z: walker.z, angle: Math.PI / 2 - walker.angle },
  truck: { x: follower.x, z: follower.z, angle: -follower.angle },
};

function addTracks(world: World): Trail[] {
  const steps = Math.floor((length - 5) / STEP_LENGTH);
  const feet = Array.from({ length: steps + 1 }, (_, i) => {
    const side = i % 2 ? FOOT_SIDE : -FOOT_SIDE;
    const at = onPath(length - 5 - (steps - i) * STEP_LENGTH, side);
    return bootprint(new Vector3(at.x, 0, at.z), at.angle);
  });
  const tyres = Array.from({ length: Math.floor((length - 6.1) / TREAD_GAP) }, (_, i) =>
    mergeGeometries(
      [-0.7, 0.7].map((wheel) => {
        const at = onPath(i * TREAD_GAP, TRUCK_SIDE + wheel);
        return mark(new PlaneGeometry(0.08, 0.26), new Vector3(at.x, 0, at.z), at.angle);
      }),
    ),
  );
  return [addTrail(world, feet, STEP_LENGTH), addTrail(world, tyres, TREAD_GAP)];
}

type Triple = [x: number, y: number, z: number];

/** Pierre posée sur une de ses faces, `height` mètres au-dessus du sol. */
function stone(world: World, parent: Object3D, x: number, z: number, size: number, height = -0.03) {
  const geometry = new DodecahedronGeometry(size);
  const face = new Vector3(0, 1, (1 + Math.sqrt(5)) / 2).normalize();
  geometry.applyQuaternion(new Quaternion().setFromUnitVectors(face, new Vector3(0, -1, 0)));
  geometry.scale(1.3, 0.8, 1);
  geometry.computeBoundingBox();
  const bottom = geometry.boundingBox?.min.y ?? 0;
  const at: Triple = [x, drawnHeight(x, z) + height - bottom, z];
  world.add(parent, geometry, palette.rock, at, [0, x * 7, 0]);
}

/** Surface tendue entre deux lignes, avec un creux au milieu. */
function cloth(from: Vector3[], to: Vector3[], rows: number, sag: number): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const columns = from.length;
  for (let j = 0; j <= rows; j++) {
    const s = j / rows;
    from.forEach((start, i) => {
      const at = start.clone().lerp(to[i] ?? start, s);
      const dip = sag * Math.sin(Math.PI * s) * Math.sin((Math.PI * i) / (columns - 1));
      positions.push(at.x, at.y - dip, at.z);
      if (i === columns - 1 || j === rows) return;
      const a = j * columns + i;
      indices.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Bâche : elle monte le long du 4x4, passe sur une barre, et redescend jusqu'au sol sous des pierres. */
function addShelter(world: World, truck: Object3D): { shelter: Group; slope: Mesh } {
  const shelter = new Group();
  shelter.name = "shelter";
  world.scene.add(shelter);
  const columns = 18;
  const line = (point: (x: number) => Vector3) =>
    Array.from({ length: columns + 1 }, (_, i) => point(BACK + ((FRONT - BACK) * i) / columns));
  const high = (y: number, z: number) => line((x) => truck.localToWorld(new Vector3(x, y, z)));
  const low = (z: number) =>
    line((x) => {
      const at = truck.localToWorld(new Vector3(x, 0, z));
      return at.setY(drawnHeight(at.x, at.z) + 0.012);
    });
  const ridge = high(2.02, -0.62);
  const middle = high(1.05, -0.92);
  const hem = low(-3.05);
  world.add(shelter, cloth(low(-0.92), middle, 6, 0), palette.orange);
  world.add(shelter, cloth(middle, ridge, 6, 0), palette.orange);
  const slope = world.add(shelter, cloth(ridge, hem, 14, 0.09), palette.orange);
  world.add(shelter, cloth(hem, low(-3.4), 1, 0), palette.orange);

  const local = new Group();
  local.position.copy(truck.position);
  local.quaternion.copy(truck.quaternion);
  shelter.add(local);
  world.bar(local, [BACK - 0.06, 1.98, -0.6], [FRONT + 0.06, 1.98, -0.6], 0.03, palette.ink);
  world.bar(local, [FRONT + 0.03, -0.15, -0.6], [FRONT + 0.03, 2.08, -0.6], 0.032, palette.ink);
  for (const x of [-0.3, 0.26]) {
    world.bar(local, [x, 1.97, -0.4], [x, 1.97, -0.6], 0.02, palette.cream);
  }
  [0.02, 0.27, 0.5, 0.74, 0.97].forEach((u, i) => {
    const at = truck.localToWorld(new Vector3(BACK + (FRONT - BACK) * u, 0, -3.24));
    stone(world, shelter, at.x, at.z, 0.13 + 0.03 * ((i * 2) % 3), 0.03);
  });

  const lantern = new Group();
  lantern.position.copy(LANTERN).setY(drawnHeight(LANTERN.x, LANTERN.z));
  shelter.add(lantern);
  world.add(lantern, cylinder(0.065, 0.075, 0.05, 16), palette.ink, [0, 0.025, 0]);
  const glass = cylinder(0.05, 0.05, 0.13, 16);
  world.add(lantern, glass, "#ffe9a8", [0, 0.115, 0], [0, 0, 0], Kind.glowing);
  world.add(lantern, cylinder(0.035, 0.065, 0.04, 16), palette.ink, [0, 0.2, 0]);
  return { shelter, slope };
}

export type TripPlace = "trek" | "storm" | "shelter";

/** Où se place la caméra et ce qu'elle regarde : x, hauteur au-dessus du sable et z, depuis le sujet. */
const frames: Record<TripPlace, { subject: { x: number; z: number }; wide: Frame; narrow: Frame }> =
  {
    trek: {
      subject: TREK.explorer,
      wide: { eye: [1.4, 2.9, 19], target: [1, 3.3], pan: 3 },
      narrow: { eye: [1.4, 2.9, 16], target: [-0.8, 1.3], pan: 0 },
    },
    storm: {
      subject: PARKED,
      wide: { eye: [4.5, 1.2, 5.4], target: [1.3, 1.15], pan: 1.2 },
      narrow: { eye: [5, 1.2, 7], target: [0.7, 0.8], pan: 0 },
    },
    shelter: {
      subject: PARKED,
      wide: { eye: [2.6, 1.2, 7.1], target: [1.7, 1.05], pan: 1.2 },
      narrow: { eye: [2.6, 1.2, 9], target: [1.1, 0.7], pan: 0 },
    },
  };
interface Frame {
  eye: Triple;
  target: [x: number, y: number];
  /** Glissement de la caméra quand le pointeur va d'un bord à l'autre, en mètres. */
  pan: number;
}

export function filmTrip(
  place: TripPlace,
  isNarrow: boolean,
  sway: number,
  camera: PerspectiveCamera,
): void {
  const { subject, wide, narrow } = frames[place];
  const { eye, target, pan } = isNarrow ? narrow : wide;
  const x = subject.x + eye[0];
  const z = subject.z + eye[2];
  const toX = subject.x + target[0];
  camera.position.set(x + sway * pan, groundHeight(x, z) + eye[1], z);
  camera.lookAt(toX, groundHeight(toX, subject.z) + target[1], subject.z);
}

export interface Trip {
  show(place: TripPlace | undefined): void;
  /** Le vent efface les traces, les plus anciennes d'abord, et fait battre la bâche. */
  blow(wind: number, gust: number): void;
}

export function addTrip(world: World, stand: Stand): Trip {
  const tracks = addTracks(world);
  stone(world, world.scene, TREK_ROCK.x, TREK_ROCK.z, 0.36, -0.12);
  stone(world, world.scene, TREK_ROCK.x + 0.75, TREK_ROCK.z - 0.5, 0.15);
  stone(world, world.scene, TREK_ROCK.x + 1.9, TREK_ROCK.z + 0.6, 0.1);
  const parked = new Group();
  stand(parked, PARKED.x, PARKED.z, PARKED.angle, true);
  parked.updateMatrixWorld(true);
  const { shelter, slope } = addShelter(world, parked);

  const bag = raidBackpack(world);
  world.scene.add(bag);
  const dropBag = (along: number, out: number) => {
    const at = parked.localToWorld(new Vector3(along, 0, -out));
    stand(bag, at.x, at.z, PARKED.angle);
    bag.position.y += 0.5;
  };

  const points = slope.geometry.getAttribute("position");
  const still = points.clone();
  return {
    show(place) {
      for (const { mesh } of tracks) mesh.visible = place === "trek";
      shelter.visible = place === "shelter";
      bag.visible = place === "storm" || place === "shelter";
      // il bouche le vide entre les roues, ou attend au sec sous la bâche
      if (place === "shelter") dropBag(-0.15, 1.62);
      else dropBag(0.12, 0.8);
    },
    blow(wind, gust) {
      for (const { mesh, perMark } of tracks) {
        const marks = mesh.geometry.getAttribute("position").count / perMark;
        const gone = Math.floor(marks * Math.min(1, wind * 1.1));
        mesh.geometry.setDrawRange(gone * perMark, (marks - gone) * perMark);
      }
      if (!shelter.visible) return;
      for (let i = 0; i < points.count; i++) {
        const row = Math.floor(i / 19) / 14;
        const wave = Math.sin(row * 9 - gust * 11 + still.getZ(i) * 2.2);
        points.setY(i, still.getY(i) + 0.022 * wind * wave * Math.sin(Math.PI * row));
      }
      points.needsUpdate = true;
      slope.geometry.computeVertexNormals();
    },
  };
}
