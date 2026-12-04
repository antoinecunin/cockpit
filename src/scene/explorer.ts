import {
  type AnimationAction,
  AnimationMixer,
  type Bone,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  type Object3D,
  Quaternion,
  TorusGeometry,
  Vector3,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Color } from "./color";
import { bow, reach } from "./pose";
import { box, cylinder, Kind, palette, type World } from "./world";

type Clip = "phone" | "drink" | "walk" | "idle";
/** Assis par terre : la tête rentrée, une main sur le chapeau, ou tranquille. */
type Seat = "brace" | "rest";
export type Gesture = Clip | Seat;

export interface Explorer {
  body: Group;
  backpack: Group;
  play(gesture: Gesture): void;
  tick(seconds: number): void;
}

interface Sitting {
  pose: Map<Object3D, Quaternion>;
  /** Descente du modèle, pour que le bassin touche le sol. */
  drop: number;
}

/** Couleurs des habits. Le modèle code chaque zone par une couleur pure. */
const clothes = {
  skin: new Color("#b9764f"),
  shirt: new Color(palette.red),
  trousers: new Color("#e3c98f"),
  boots: new Color(palette.brown),
};

function dress(mesh: Mesh): void {
  const zones = mesh.geometry.getAttribute("color");
  const colors = new Float32Array(zones.count * 3);
  for (let i = 0; i < zones.count; i++) {
    const zone =
      zones.getX(i) > 0.5
        ? clothes.skin
        : zones.getY(i) > 0.5
          ? clothes.shirt
          : zones.getZ(i) > 0.5
            ? clothes.trousers
            : clothes.boots;
    zone.toArray(colors, i * 3);
  }
  mesh.geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
}

const worldPosition = (object: Object3D) => object.getWorldPosition(new Vector3());

/** Chapeau à large bord, avec protège-nuque et lunettes. */
function hat(world: World): Group {
  const group = new Group();
  const brim = new CylinderGeometry(0.13, 0.27, 0.035, 34, 1);
  const p = brim.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.5 * p.getX(i) ** 2);
  world.add(group, brim, palette.cream);
  world.add(group, cylinder(0.105, 0.135, 0.13, 24), palette.cream, [0, 0.07, 0]);
  world.add(group, cylinder(0.137, 0.14, 0.03, 24), palette.ink, [0, 0.025, 0]);
  const neckFlap = new CylinderGeometry(
    0.125,
    0.17,
    0.22,
    20,
    2,
    true,
    Math.PI * 0.55,
    Math.PI * 0.9,
  );
  world.add(group, neckFlap, palette.cream, [0, -0.11, 0]);
  world.add(group, box(0.17, 0.045, 0.04, 0.012), palette.ink, [0, -0.055, 0.115]);
  group.rotation.x = -0.05;
  return group;
}

export function raidBackpack(world: World): Group {
  const group = new Group();
  world.add(group, box(0.36, 0.62, 0.26, 0.07), palette.teal);
  world.add(group, box(0.34, 0.15, 0.28, 0.06), palette.orange, [0, 0.36, 0]);
  world.add(group, box(0.25, 0.28, 0.1), palette.orange, [0, -0.08, -0.16]);
  const mat = cylinder(0.085, 0.085, 0.5, 16);
  world.add(group, mat, palette.yellow, [0, -0.41, -0.02], [0, 0, Math.PI / 2]);
  for (const side of [-1, 1]) {
    const strap = new TorusGeometry(0.2, 0.028, 7, 18, Math.PI);
    const at: [number, number, number] = [side * 0.11, 0.12, 0.17];
    world.add(group, strap, palette.ink, at, [0, Math.PI / 2, 0]).scale.set(0.75, 1.15, 1.35);
  }
  return group;
}

function phone(world: World): Group {
  const group = new Group();
  world.add(group, box(0.085, 0.16, 0.02, 0.01), palette.ink);
  const screen = box(0.07, 0.135, 0.022, 0.005);
  world.add(group, screen, palette.screen, [0, 0, -0.002], [0, 0, 0], Kind.glowing);
  group.rotation.x = 0.5;
  return group;
}

function flask(world: World): Group {
  const group = new Group();
  world.add(group, cylinder(0.042, 0.042, 0.24, 14), palette.water);
  world.add(group, cylinder(0.028, 0.028, 0.05, 12), palette.ink, [0, 0.14, 0]);
  group.rotation.x = -1.9;
  return group;
}

/** Explorateur de 1,80 m : corps et gestes Microsoft Rocketbox, habits et matériel du site. */
export async function addExplorer(world: World): Promise<Explorer> {
  const model = await new GLTFLoader().loadAsync("/modeles/explorateur.glb");
  const body = world.place(0, 0);
  // tout se mesure depuis l'origine : l'explorateur est déplacé ensuite
  body.position.set(0, 0, 0);
  body.add(model.scene);

  const bones = new Map<string, Object3D>();
  model.scene.traverse((o) => {
    if ((o as Bone).isBone) bones.set(o.name.replace(/[_ ]/g, "").toLowerCase(), o);
    if (o instanceof Mesh) {
      dress(o);
      o.frustumCulled = false;
      world.ink(o, "#ffffff", Kind.object, true);
    }
  });
  const bone = (name: string): Object3D => {
    const found = bones.get(`bip01${name}`);
    if (!found) throw new Error(`Os introuvable : ${name}`);
    return found;
  };

  /** Pose un objet à une position de la scène, puis l'accroche à un os. */
  const wear = (object: Group, to: Object3D, position: Vector3) => {
    object.position.copy(position);
    body.add(object);
    body.updateMatrixWorld(true);
    to.attach(object);
  };

  body.updateMatrixWorld(true);
  const head = bone("head");
  const chest = bones.get("bip01spine2") ?? bone("spine1");
  const chestAt = worldPosition(chest);
  wear(hat(world), head, worldPosition(head).add(new Vector3(0, 0.125, 0.02)));
  const backpack = raidBackpack(world);
  backpack.name = "backpack";
  wear(backpack, chest, chestAt.clone().add(new Vector3(0, 0, -0.25)));
  const sensor = new Group();
  const disc = cylinder(0.04, 0.04, 0.03, 16);
  world.add(sensor, disc, palette.screen, [0, 0, 0], [Math.PI / 2, 0, 0], Kind.glowing);
  wear(sensor, chest, chestAt.clone().add(new Vector3(-0.07, -0.03, 0.15)));

  const mixer = new AnimationMixer(model.scene);
  const action = (name: Clip): AnimationAction => {
    const clip = model.animations.find((c) => c.name === name);
    if (!clip) throw new Error(`Animation introuvable : ${name}`);
    return mixer.clipAction(clip);
  };
  const actions: Record<Clip, AnimationAction> = {
    phone: action("phone"),
    drink: action("drink"),
    walk: action("walk"),
    idle: action("idle"),
  };

  /** Met l'objet dans la main la plus proche du visage, et renvoie l'instant où elle l'est. */
  const hold = (gesture: Clip, object: Group): number => {
    const { time, hand } = closestHand(actions[gesture]);
    actions[gesture].play();
    actions[gesture].time = time;
    mixer.update(0);
    body.updateMatrixWorld(true);
    const finger = bones.get(`bip01${hand}finger2`) ?? bone(`${hand}hand`);
    const grip = worldPosition(bone(`${hand}hand`)).lerp(worldPosition(finger), 1.1);
    wear(object, bone(`${hand}hand`), grip);
    object.visible = false;
    actions[gesture].stop();
    return time;
  };

  const closestHand = (a: AnimationAction) => {
    const steps = 120;
    let best = { distance: Number.POSITIVE_INFINITY, time: 0, hand: "r" };
    a.play();
    for (let i = 0; i < steps; i++) {
      const time = (a.getClip().duration * i) / steps;
      a.time = time;
      mixer.update(0);
      body.updateMatrixWorld(true);
      const face = worldPosition(head);
      for (const hand of ["r", "l"]) {
        const distance = worldPosition(bone(`${hand}hand`)).distanceTo(face);
        if (distance < best.distance) best = { distance, time, hand };
      }
    }
    a.stop();
    return best;
  };

  const held: Partial<Record<Clip, Group>> = { phone: phone(world), drink: flask(world) };
  const startAt: Partial<Record<Clip, number>> = {};
  for (const gesture of ["phone", "drink"] as const) {
    const object = held[gesture];
    if (object) startAt[gesture] = hold(gesture, object);
  }

  const limb = (side: "l" | "r", ...names: [string, string, string]) =>
    names.map((name) => bone(side + name)) as [Object3D, Object3D, Object3D];
  /** Hauteur de la hanche quand il est assis par terre. */
  const SEAT_HEIGHT = 0.065;

  /** Pose assise, calculée une fois pour toutes : dos en arrière, genoux pliés. */
  const sit = (seat: Seat): Sitting => {
    const away = { position: body.position.clone(), quaternion: body.quaternion.clone() };
    body.position.set(0, 0, 0);
    body.quaternion.identity();
    actions.idle.reset().play();
    mixer.update(0);
    body.updateMatrixWorld(true);
    const feet = (["l", "r"] as const).map((side) => bone(`${side}foot`));
    const soles = feet.map((foot) => foot.getWorldQuaternion(new Quaternion()));
    const hip = worldPosition(bone("lthigh")).y - SEAT_HEIGHT;
    const from = (x: number, y: number, z: number) => new Vector3(x, y + hip, z);

    const braced = seat === "brace";
    bow(bone("pelvis"), -0.22);
    bow(bone("spine1"), braced ? 0.3 : 0.12);
    bow(chest, braced ? 0.34 : 0.14);
    bow(bone("neck"), braced ? 0.28 : 0.1);
    bow(head, braced ? 0.3 : 0.1);
    for (const [i, side] of (["l", "r"] as const).entries()) {
      const out = side === "l" ? 1 : -1;
      const ankle = from(out * 0.13, 0.072, (side === "l" ? 0.44 : 0.5) - (braced ? 0.06 : 0));
      reach(limb(side, "thigh", "calf", "foot"), ankle, new Vector3(out * 0.16, 1, 0.4));
      const foot = feet[i];
      const sole = soles[i];
      const leg = foot?.parent?.getWorldQuaternion(new Quaternion());
      if (foot && sole && leg) foot.quaternion.copy(leg.invert().multiply(sole));
      body.updateMatrixWorld(true);
      const knee = worldPosition(bone(`${side}calf`));
      const wrist = knee.add(new Vector3(-out * 0.05, 0.075, 0.1));
      const arm = limb(side, "upperarm", "forearm", "hand");
      if (braced && side === "r") {
        wrist.copy(worldPosition(head)).add(new Vector3(-0.2, 0.1, 0.12));
        reach(arm, wrist, new Vector3(-1, -0.5, 0.4));
      } else {
        reach(arm, wrist, new Vector3(out, -0.6, -0.2));
      }
    }
    const pose = new Map<Object3D, Quaternion>();
    for (const o of bones.values()) pose.set(o, o.quaternion.clone());
    actions.idle.stop();
    body.position.copy(away.position);
    body.quaternion.copy(away.quaternion);
    return { pose, drop: -hip };
  };
  const seats: Record<Seat, Sitting> = {
    brace: sit("brace"),
    rest: sit("rest"),
  };
  const isSeat = (gesture: Gesture): gesture is Seat => gesture in seats;

  let current: Gesture | undefined;
  let breath = 0;
  return {
    body,
    backpack,
    play(gesture) {
      if (gesture === current) return;
      if (current && !isSeat(current)) {
        actions[current].stop();
        const object = held[current];
        if (object) object.visible = false;
      }
      current = gesture;
      model.scene.position.y = isSeat(gesture) ? seats[gesture].drop : 0;
      if (isSeat(gesture)) {
        for (const [o, rotation] of seats[gesture].pose) o.quaternion.copy(rotation);
        return;
      }
      actions[gesture].reset().play();
      actions[gesture].time = startAt[gesture] ?? 0;
      // sans animation, `tick` n'est jamais appelé : il faut prendre la pose ici
      mixer.update(0);
      const object = held[gesture];
      if (object) object.visible = true;
    },
    tick(seconds) {
      if (!current || !isSeat(current)) {
        mixer.update(seconds);
        return;
      }
      // assis, il respire
      const upright = seats[current].pose.get(chest);
      breath += seconds;
      if (upright) chest.quaternion.copy(upright);
      chest.rotateZ(0.018 * Math.sin(breath * 1.9));
    },
  };
}
