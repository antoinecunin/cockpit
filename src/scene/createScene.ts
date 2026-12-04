import {
  DirectionalLight,
  type Group,
  LinearSRGBColorSpace,
  MathUtils,
  Mesh,
  type MeshLambertMaterial,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  type Scene,
  Timer,
  Vector3,
  WebGLRenderer,
} from "three";
import { addBeacon, addCamp, BEACON, LAMP } from "./camp";
import { Color } from "./color";
import { addExplorer, type Gesture } from "./explorer";
import { drawnHeight, groundHeight } from "./ground";
import { createInkRenderer, inkUniforms } from "./ink";
import { addNature } from "./nature";
import { addGuard, addTruck } from "./robots";
import { applySky } from "./sky";
import { addTrip, filmTrip, LANTERN, PARKED, SEATED, SEATED_INSIDE, TREK, TRIP } from "./trip";
import { AT_BEACON, createWalk, TRUCK_AT_BEACON, travelSeconds } from "./walk";
import { World } from "./world";

export type Place =
  | "camp"
  | "leak"
  | "walk"
  | "beacon"
  | "back"
  | "shade"
  | "night"
  /** Jour 38 : en voyage dans les dunes, puis la tempête, sans abri ou sous l'abri. */
  | "trek"
  | "storm"
  | "shelter";

/** Ce que le décor montre : un lieu, une heure et l'état du camp. */
export interface View {
  place: Place;
  hour: number;
  /** Le vent a couvert les panneaux de sable. */
  dusty: boolean;
  /** Le robinet d'un réservoir goutte. */
  leaking: boolean;
  guard: "patrol" | "sweep" | "snake";
  /** Sable dans l'air, de 0 (rien) à 1 (tempête). */
  wind?: number;
  /** La tempête est passée : plus aucune trace de pas. */
  swept?: boolean;
}

interface Setup {
  explorer?: { x: number; z: number; angle: number; gesture: Gesture; backpack: boolean };
  truck: { x: number; z: number; angle: number };
}

const setups: Record<Exclude<Place, "walk" | "back">, Setup> = {
  camp: {
    explorer: { x: -1.7, z: 4.4, angle: 0.35, gesture: "phone", backpack: true },
    truck: { x: 0.6, z: -0.6, angle: -0.45 },
  },
  // en plein soleil, devant le réservoir
  leak: {
    explorer: { x: -0.4, z: -4.6, angle: -2.1, gesture: "idle", backpack: false },
    truck: { x: 3.6, z: -1.2, angle: -0.45 },
  },
  shade: {
    explorer: { x: -2.3, z: -4.4, angle: 0.35, gesture: "drink", backpack: false },
    truck: { x: 1.2, z: -1.2, angle: -0.45 },
  },
  beacon: {
    explorer: { ...AT_BEACON, angle: Math.PI / 2, gesture: "idle", backpack: true },
    truck: { ...TRUCK_AT_BEACON, angle: 0 },
  },
  night: { truck: { x: 0.6, z: -0.6, angle: -0.45 } },
  trek: {
    explorer: { ...TREK.explorer, gesture: "phone", backpack: true },
    truck: TREK.truck,
  },
  storm: { explorer: { ...SEATED, gesture: "brace", backpack: false }, truck: PARKED },
  shelter: { explorer: { ...SEATED_INSIDE, gesture: "rest", backpack: false }, truck: PARKED },
};

/** Budget de pixels : au-delà, l'image est calculée plus petite puis agrandie. */
const MAX_PIXELS = 1.35e6;
const MIN_PIXELS = 0.4e6;
/** Le décor est redessiné 30 fois par seconde au plus : c'est assez fluide, et la carte graphique respire. */
const FRAME_SECONDS = 1 / 30;

function standOn(object: Group, x: number, z: number, angle: number, slope = false): void {
  object.position.set(x, drawnHeight(x, z), z);
  object.rotation.set(0, angle, 0);
  if (slope) followSlope(object);
}

/** Incline un véhicule selon la pente. */
function followSlope(object: Group): void {
  const { x, z } = object.position;
  const normal = new Vector3(
    groundHeight(x - 1, z) - groundHeight(x + 1, z),
    2,
    groundHeight(x, z - 1) - groundHeight(x, z + 1),
  ).normalize();
  object.quaternion.premultiply(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), normal));
}

/** Une tempête sans vent précisé souffle à pleine force. */
function windOf({ place, wind }: View): number {
  return wind ?? (place === "storm" || place === "shelter" ? 1 : 0);
}

const HIGHLIGHT = new Color("#ffd63d");

export interface SceneHandle {
  camera: PerspectiveCamera;
  scene: Scene;
  /** Surligne ces objets, et eux seuls. */
  highlight(objects: Object3D[]): void;
  show(view: View): void;
  /** Arrête tout calcul. La dernière image reste affichée. */
  pause(paused: boolean): void;
  dispose(): void;
}

export interface SceneOptions {
  view: View;
  /** Appelé avant chaque image, une fois la caméra placée. */
  onFrame?: (seconds: number, camera: PerspectiveCamera) => void;
}

export async function createScene(
  canvas: HTMLCanvasElement,
  { view: firstView, onFrame }: SceneOptions,
): Promise<SceneHandle> {
  const world = new World();
  addNature(world);
  const nature = world.scene.children.length;
  const { dust, leak, flutter } = addCamp(world);
  const guard = addGuard(world);
  const camp = world.scene.children.slice(nature);
  const beacon = addBeacon(world);
  const truck = addTruck(world);
  const explorer = await addExplorer(world);
  const walk = createWalk(world, explorer.body, truck, beacon, standOn);
  const trip = addTrip(world, standOn);

  const sun = new DirectionalLight(0xffffff, Math.PI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072);
  const area = { left: -110, right: 110, top: 95, bottom: -70, near: 1, far: 520 };
  Object.assign(sun.shadow.camera, area);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.1;
  world.scene.add(sun, sun.target);

  const renderer = new WebGLRenderer({ canvas });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const uniforms = inkUniforms();
  const ink = createInkRenderer(renderer, world, uniforms);
  const camera = new PerspectiveCamera(34, 1, 0.1, 900);

  let pixels = MAX_PIXELS;
  let redraw = true;
  const resize = () => {
    redraw = true;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    ink.resize(width, height, Math.min(2, devicePixelRatio, Math.sqrt(pixels / (width * height))));
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1.2 ? 44 : 34;
    camera.updateProjectionMatrix();
  };
  let paused = false;
  const observer = new ResizeObserver(() => {
    resize();
    if (paused) loop(); // changer de taille efface l'image
  });
  observer.observe(canvas);
  resize();

  let pointer = 0;
  const onPointer = (e: PointerEvent) => {
    pointer = e.clientX / innerWidth - 0.5;
  };
  addEventListener("pointermove", onPointer);

  const stillness = matchMedia("(prefers-reduced-motion: reduce)");
  // Appareil trop lent : image plus petite, puis décor fixe, redessiné seulement s'il change.
  let frozen = false;
  let samples = 0;
  let sampled = 0;
  const watchSpeed = (seconds: number) => {
    samples++;
    sampled += Math.min(seconds, 0.25); // un blocage isolé n'est pas de la lenteur
    if (sampled < 1.5) return;
    const average = sampled / samples;
    samples = 0;
    sampled = 0;
    if (average < 1 / 24) return;
    if (average > 0.2 || pixels <= MIN_PIXELS) {
      frozen = average > 1 / 15;
      redraw = true;
      return;
    }
    pixels = Math.max(MIN_PIXELS, pixels * 0.6);
    resize();
  };
  const onVisibility = () => {
    samples = 0;
    sampled = 0;
    timer.reset();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const timer = new Timer();
  let view = firstView;
  let hour = view.hour;
  let startHour = hour;
  let wind = 0;
  let gust = 0;
  let travelled = 0;
  let shadowHour = Number.NaN;
  let place: Place | undefined;
  let sway = 0;
  let frame = 0;
  let pending = 0;
  let highlighted: { color: Color; before: Color }[] = [];

  const enter = (next: Place) => {
    place = next;
    shadowHour = Number.NaN;
    walk.hide();
    wind = windOf(view);
    const away = next === "trek" || next === "storm" || next === "shelter";
    for (const object of camp) object.visible = !away;
    trip.show(away ? next : undefined);
    sun.target.position.set(away ? TRIP.x : 0, 0, away ? TRIP.z : 0);
    uniforms.lamp.value.copy(next === "shelter" ? LANTERN : LAMP);
    uniforms.lampReach.value = next === "shelter" ? 0.36 : 1;
    if (next === "walk" || next === "back") {
      travelled = 0;
      startHour = next === "walk" ? view.hour - 0.6 : hour;
      explorer.body.visible = true;
      explorer.backpack.visible = true;
      explorer.play("walk");
      return;
    }
    if (next === "beacon") walk.arrive();
    const setup = setups[next];
    standOn(truck, setup.truck.x, setup.truck.z, setup.truck.angle, true);
    // à 1,5 km du camp, la balise ne se voit pas depuis les tentes
    beacon.visible = next === "beacon";
    explorer.body.visible = setup.explorer !== undefined;
    if (setup.explorer) {
      standOn(explorer.body, setup.explorer.x, setup.explorer.z, setup.explorer.angle);
      explorer.backpack.visible = setup.explorer.backpack;
      explorer.play(setup.explorer.gesture);
    }
  };

  const aim = () => {
    const narrow = camera.aspect < 1.2;
    const walking = place === "walk" || place === "back";
    const filmed = walking && walk.show(travelled, place === "back", camera);
    if (filmed) {
      // la marche a sa propre caméra
    } else if (place === "beacon" || walking) {
      const x = BEACON.x - 2.6;
      const z = BEACON.z + (narrow ? 14 : 13);
      camera.position.set(x + sway * 2.5, groundHeight(x, z) + 1.6, z);
      camera.lookAt(x + 0.4, groundHeight(BEACON.x, BEACON.z) + (narrow ? 1.6 : 2.6), BEACON.z - 4);
    } else if (place === "trek" || place === "storm" || place === "shelter") {
      filmTrip(place, narrow, sway, camera);
    } else {
      camera.position.set((narrow ? -0.6 : 0.75) + sway * 3.5, 1.85, 18.4);
      camera.lookAt(narrow ? -0.8 : 0.7, narrow ? 3.2 : 3.9, -6);
    }
    camera.updateMatrixWorld();
  };

  const loop = () => {
    timer.update();
    const elapsed = timer.getDelta();
    if (!frozen) watchSpeed(elapsed);
    pending += elapsed;
    // un nouveau lieu se dessine tout de suite : Gil a besoin de la bonne caméra
    if (view.place === place && pending < FRAME_SECONDS - 0.004) {
      onFrame?.(Math.min(0.1, elapsed), camera);
      return;
    }
    const seconds = Math.min(0.1, pending);
    pending = 0;
    const still = frozen || stillness.matches;
    if (still && !redraw) {
      onFrame?.(Math.min(0.1, elapsed), camera);
      return;
    }
    redraw = false;
    if (view.place !== place) enter(view.place);
    if (place === "walk" || place === "back") {
      // l'heure défile avec la marche ; sans animation, on montre le milieu du trajet
      const total = travelSeconds[place];
      travelled = still ? total / 2 : Math.min(total, travelled + seconds);
      hour = startHour + (view.hour - startHour) * (travelled / total);
    } else {
      hour += (view.hour - hour) * (still ? 1 : Math.min(1, seconds * 2.8));
      if (Math.abs(view.hour - hour) < 0.002) hour = view.hour;
    }
    const blowing = windOf(view);
    wind += (blowing - wind) * (still ? 1 : Math.min(1, seconds * 1.2));
    if (Math.abs(blowing - wind) < 0.004) wind = blowing;
    if (!still && wind > 0) gust += seconds * (0.4 + 0.6 * wind);
    uniforms.wind.value = wind;
    uniforms.gust.value = gust;
    applySky(hour, uniforms, sun, wind);
    sun.position.add(sun.target.position);
    // dans la tempête, il fait assez sombre pour allumer
    const dark = place === "shelter" ? 1 : MathUtils.smoothstep(wind, 0.6, 1);
    uniforms.lampGlow.value = Math.max(uniforms.night.value, dark);
    flutter(wind, gust);
    trip.blow(view.swept ? 1 : wind, gust);

    if (!still) {
      explorer.tick(seconds);
      uniforms.boil.value = (Math.floor(timer.getElapsed() / 0.52) * 1.7) % 50;
    }
    const round = still ? 0 : timer.getElapsed() / 9;
    for (const layer of dust) layer.visible = view.dusty;
    leak.visible = view.leaking;
    guard.brush.visible = view.guard === "sweep";
    guard.spotted.visible = view.guard === "snake";
    if (view.guard === "sweep") {
      // il longe les panneaux, brosse levée
      const x = 5.4 + Math.sin(round * 4) * 1.4;
      standOn(guard.body, x, -3.45 + (x - 4.5) * 0.12, -0.12);
      guard.brush.rotation.y = Math.PI;
    } else if (view.guard === "snake") {
      standOn(guard.body, -5.5, 5, 0.05);
    } else {
      const x = -5.6 + Math.sin(round) * 1.5;
      standOn(guard.body, x, 2.6 + Math.cos(round) * 0.7, round + Math.PI);
    }

    sway += (pointer - sway) * (still ? 0 : 0.04);
    aim();
    onFrame?.(Math.min(0.1, elapsed), camera);

    // les ombres sont refaites quand le soleil bouge, et de temps en temps pour les personnages
    // (elles coûtent cher : jamais à chaque image, même quand l'heure défile)
    frame++;
    const settled = view.hour === hour && shadowHour !== hour;
    const sunMoved = !(Math.abs(hour - shadowHour) < 0.01);
    const refresh = Number.isNaN(shadowHour) || settled || frame % (sunMoved ? 5 : 8) === 0;
    if (refresh) shadowHour = hour;
    renderer.shadowMap.needsUpdate = refresh && (!still || sunMoved || settled);
    ink.render(camera);
  };
  renderer.setAnimationLoop(loop);

  return {
    camera,
    scene: world.scene,
    highlight(objects) {
      for (const { color, before } of highlighted) color.copy(before);
      highlighted = [];
      for (const object of objects) {
        object.traverse((part) => {
          if (!(part instanceof Mesh)) return;
          const { emissive, userData } = part.material as MeshLambertMaterial;
          // plus jaune, et en pleine lumière même à l'ombre
          for (const color of [emissive, userData.flatColor as Color]) {
            highlighted.push({ color, before: color.clone() });
          }
          emissive.setScalar(1);
          userData.flatColor.lerp(HIGHLIGHT, 0.5);
        });
      }
      redraw = true;
    },
    show(next) {
      view = next;
      redraw = true;
    },
    pause(next) {
      paused = next;
      onVisibility(); // ce temps ne compte ni pour les animations, ni pour mesurer la vitesse
      redraw = true;
      renderer.setAnimationLoop(paused ? null : loop);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("pointermove", onPointer);
      ink.dispose();
      sun.dispose();
      renderer.dispose();
    },
  };
}
