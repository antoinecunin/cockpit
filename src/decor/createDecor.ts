import { Mesh, type Object3D, Vector3 } from "three";
import type { Stop } from "../gil/script";
import type { SceneHandle, View } from "../scene/createScene";
import { above } from "../scene/world";
import { directions, hull, type Point } from "./hull";
import { objects, type SceneObject } from "./objects";
import "./decor.css";

/** Un doigt doit pouvoir viser le petit robot. */
const TOUCH = 22;
/** Place à garder pour une étiquette, de chaque côté du repère. */
const LABEL = 110;
/** En pixels : trop petit ou trop caché pour qu'on le reconnaisse. */
const MIN_AREA = 300;
/** Place que prennent Gil et sa bulle, au-dessus du point où il se pose. */
const BUBBLE = { height: 205, half: 180 };

/** Un objet cliquable : sa zone à l'écran, et un repère avec son nom. */
interface Spot {
  object: SceneObject;
  place: HTMLDivElement;
  button: HTMLButtonElement;
  mark: HTMLSpanElement;
  parts: { group: Object3D; points: Vector3[] }[];
  seen: boolean;
  /** Dernier contour dessiné : sans changement, la page n'est pas touchée. */
  drawn: string;
}

export interface Decor {
  show(view: View): void;
  tick(): void;
  focus(object: SceneObject): void;
  dispose(): void;
}

interface Handlers {
  visit(stop: Stop): void;
  open(object: SceneObject): void;
}

/** Points les plus avancés dans chaque direction : assez pour entourer l'objet. */
function outline(group: Object3D): Vector3[] {
  const inside = group.matrixWorld.clone().invert();
  const far = directions.map(() => ({ reach: Number.NEGATIVE_INFINITY, at: new Vector3() }));
  const p = new Vector3();
  group.traverseVisible((part) => {
    if (!(part instanceof Mesh)) return;
    const vertices = part.geometry.getAttribute("position");
    for (let i = 0; i < vertices.count; i++) {
      p.fromBufferAttribute(vertices, i).applyMatrix4(part.matrixWorld).applyMatrix4(inside);
      directions.forEach((direction, k) => {
        const best = far[k];
        const reach = p.dot(direction);
        if (!best || reach <= best.reach) return;
        best.reach = reach;
        best.at.copy(p);
      });
    }
  });
  return far.map(({ at }) => at);
}

export function createDecor(
  parent: HTMLElement,
  { scene, camera, highlight }: SceneHandle,
  { visit, open }: Handlers,
): Decor {
  const layer = document.createElement("div");
  layer.className = "decor";
  layer.setAttribute("role", "group");
  layer.setAttribute("aria-label", "Objets du décor");
  // sous Gil et sa bulle
  parent.querySelector("canvas")?.after(layer);

  const groupsOf = ({ shape }: SceneObject): Object3D[] =>
    typeof shape === "string" ? scene.getObjectsByProperty("name", shape) : [];

  const perchOf = (object: SceneObject): Vector3 => {
    const [x, y, z] = object.perch;
    const group = groupsOf(object)[0];
    return object.onGround || !group ? above(x, y, z) : group.localToWorld(new Vector3(x, y, z));
  };

  /** Sans place pour sa bulle au-dessus de l'objet, Gil se pose par terre, devant. */
  const landing = (object: SceneObject): Vector3 => {
    const perch = perchOf(object);
    const onScreen = (p: Vector3) => {
      const { x, y } = p.clone().project(camera);
      return { x: ((x + 1) / 2) * free.width, y: ((1 - y) / 2) * free.height };
    };
    const { x, y } = onScreen(perch);
    const [caption, phone, hours] = free.covers;
    const under = caption && caption.left < x + BUBBLE.half && caption.right > x - BUBBLE.half;
    const ceiling = under ? caption.bottom : 0;
    if (y - ceiling >= BUBBLE.height) return perch;
    // plus bas, on ne pourrait plus le toucher ; sur téléphone, l'outil est sous le décor
    const bottom = hours?.height ? hours : phone;
    const floor = (bottom?.top ?? free.height) - 6;
    const at = perch.clone();
    for (let step = 0; step < 1; step += 0.01) {
      const p = perch.clone().lerp(camera.position, step);
      const next = above(p.x, 0, p.z);
      if (onScreen(next).y > floor) break;
      at.copy(next);
      if (onScreen(at).y - ceiling >= BUBBLE.height) break;
    }
    return at;
  };

  const spots = objects.map((object): Spot => {
    const place = document.createElement("div");
    place.hidden = true;
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", object.name);
    const mark = document.createElement("span");
    mark.className = object.landmark ? "mark landmark" : "mark";
    mark.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.textContent = object.name;
    mark.append(label);
    place.append(button, mark);
    layer.append(place);

    const light = () => highlight(groupsOf(object));
    const unlight = () => highlight([]);
    button.addEventListener("pointerenter", light);
    button.addEventListener("pointerleave", () => {
      unlight();
      place.classList.remove("asked");
    });
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) light();
    });
    button.addEventListener("blur", () => {
      unlight();
      place.classList.remove("asked");
    });
    button.addEventListener("click", () => {
      place.classList.add("asked"); // Gil en parle : plus besoin de l'étiquette
      visit({ at: landing(object), line: { text: object.gil, open: () => open(object) } });
    });
    return { object, place, button, mark, parts: [], seen: false, drawn: "" };
  });

  // le texte d'abord : c'est le premier de la page
  const panels = [...document.querySelectorAll(".corner, .phone, .hours")];
  /** Place libre à l'écran, entre le texte, les chapitres et le téléphone. Mesurée rarement. */
  let free = { width: 0, height: 0, covers: [] as DOMRect[] };
  const measure = () => {
    const area = parent.getBoundingClientRect();
    const covers = panels.map((element) => {
      const box = element.getBoundingClientRect();
      return new DOMRect(box.x - area.x, box.y - area.y, box.width, box.height);
    });
    free = { width: area.width, height: area.height, covers };
    for (const spot of spots) spot.drawn = "";
  };
  const observer = new ResizeObserver(measure);
  for (const element of [parent, ...panels]) observer.observe(element);

  /** Partie visible de l'objet, une fois retiré ce que les textes et le téléphone recouvrent. */
  const visiblePart = (shape: Point[]) => {
    const xs = shape.map(([x]) => x);
    const ys = shape.map(([, y]) => y);
    let left = Math.max(0, Math.min(...xs));
    let right = Math.min(free.width, Math.max(...xs));
    let top = Math.max(0, Math.min(...ys));
    let bottom = Math.min(free.height, Math.max(...ys));
    for (const c of free.covers) {
      if (c.right <= left || c.left >= right || c.bottom <= top || c.top >= bottom) continue;
      // on garde le plus grand morceau qui reste à côté
      const rests = [
        { left, right: c.left, top, bottom },
        { left: c.right, right, top, bottom },
        { left, right, top, bottom: c.top },
        { left, right, top: c.bottom, bottom },
      ];
      const size = (r: (typeof rests)[number]) =>
        Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);
      const best = rests.reduce((a, b) => (size(b) > size(a) ? b : a));
      ({ left, right, top, bottom } = best);
    }
    return { left, right, top, bottom };
  };

  const partsOf = (object: SceneObject): Spot["parts"] => {
    const { shape } = object;
    if (typeof shape !== "string") {
      return [{ group: scene, points: shape.map(([x, z]) => above(x, 0, z)) }];
    }
    return groupsOf(object).map((group) => {
      group.updateWorldMatrix(true, true);
      return { group, points: outline(group) };
    });
  };

  const projected = new Vector3();
  const draw = (spot: Spot) => {
    const shape = spot.parts.flatMap(({ group, points }) =>
      points.map((p): Point => {
        projected.copy(p).applyMatrix4(group.matrixWorld).project(camera);
        return [
          Math.round(((projected.x + 1) / 2) * free.width),
          Math.round(((1 - projected.y) / 2) * free.height),
        ];
      }),
    );
    const key = shape.join();
    if (key === spot.drawn) return;
    spot.drawn = key;
    const { left, right, top, bottom } = visiblePart(shape);
    spot.place.hidden =
      right - left < 12 || bottom - top < 12 || (right - left) * (bottom - top) < MIN_AREA;
    if (spot.place.hidden) return;
    const x = Math.round((left + right) / 2);
    const y = Math.round((top + bottom) / 2);
    const corners = [-TOUCH, TOUCH].flatMap((dx): Point[] => [
      [x + dx, y - TOUCH],
      [x + dx, y + TOUCH],
    ]);
    const zone = hull([...shape, ...corners]);
    const x0 = Math.min(left, x - TOUCH);
    const y0 = Math.min(top, y - TOUCH);
    Object.assign(spot.button.style, {
      transform: `translate(${x0}px, ${y0}px)`,
      width: `${Math.max(right, x + TOUCH) - x0}px`,
      height: `${Math.max(bottom, y + TOUCH) - y0}px`,
      clipPath: `polygon(${zone.map(([px, py]) => `${px - x0}px ${py - y0}px`).join()})`,
    });
    spot.mark.style.transform = `translate(${x}px, ${y}px)`;
    const phone = free.covers.find((c) => c.left > x && c.top < y && c.bottom > y);
    const edge = phone?.left ?? free.width;
    spot.mark.dataset.side = x < LABEL ? "left" : x > edge - LABEL ? "right" : "middle";
  };

  let shown: View["place"] | undefined;
  return {
    show(view) {
      for (const spot of spots) {
        // quand le petit robot travaille, on ne le dérange pas
        const busy = spot.object.id === "guard" && view.guard !== "patrol";
        spot.seen = spot.object.places.includes(view.place) && !busy;
        if (!spot.seen) spot.place.hidden = true;
        if (!spot.seen || view.place !== shown) spot.parts = [];
      }
      shown = view.place;
      measure();
    },
    tick() {
      for (const spot of spots) {
        if (!spot.seen) continue;
        // le contour se calcule une fois par lieu, quand les objets y sont placés
        if (spot.parts.length === 0) spot.parts = partsOf(spot.object);
        draw(spot);
      }
    },
    focus(object) {
      spots.find((s) => s.object === object)?.button.focus();
    },
    dispose() {
      observer.disconnect();
      layer.remove();
    },
  };
}
