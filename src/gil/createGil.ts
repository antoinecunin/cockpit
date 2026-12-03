import { MathUtils, type PerspectiveCamera, Vector3 } from "three";
import { drawing } from "./drawing";
import "./gil.css";
import type { Act, Line, Stop } from "./script";

/** Un corbeau pie mesure 46 à 50 cm : Gil garde sa vraie taille dans le décor. */
const LENGTH_M = 0.5;
/** Longueur du dessin, et position de ses pattes, en unités du SVG. */
const DRAWING = { length: 185, feetX: 104, feetY: 148, headX: 36, height: 150 };
/** Au loin, il reste assez grand pour être vu et touché. */
const MIN_SCALE = 0.26;
const CRY_MS = 800;
/** Ensuite sa bulle se referme : il reste là, on peut lui reparler. */
const BUBBLE_MS = 9000;

export interface Gil {
  /** Sans scène à jouer, il n'est pas là. */
  play(act: Act | undefined): void;
  /** Il vole jusqu'à un objet du décor et en parle, puis reste là jusqu'à la scène suivante. */
  visit(stop: Stop): void;
  tick(seconds: number, camera: PerspectiveCamera): void;
  dispose(): void;
}

/** Bord droit disponible : le téléphone peut recouvrir une partie du décor. */
function freeWidth(layer: HTMLElement): number {
  const phone = document.querySelector(".phone")?.getBoundingClientRect();
  const area = layer.getBoundingClientRect();
  return phone && phone.top < area.bottom - 1 ? phone.left - area.left : area.width;
}

export function createGil(parent: HTMLElement): Gil {
  const bird = document.createElement("button");
  bird.type = "button";
  bird.className = "gil";
  bird.hidden = true; // jusqu'à ce que sa place dans le décor soit connue
  bird.setAttribute("aria-label", "Gil, le corbeau");
  bird.innerHTML = drawing;

  const cry = document.createElement("span");
  cry.className = "gil-cry";
  cry.textContent = "Kraa !";
  cry.setAttribute("aria-hidden", "true");

  const bubble = document.createElement("div");
  bubble.className = "gil-bubble";
  bubble.hidden = true;
  const text = document.createElement("p");
  text.setAttribute("role", "status");
  const buttons = document.createElement("div");
  const more = document.createElement("button");
  more.type = "button";
  more.textContent = "Dis-m'en plus";
  const hush = document.createElement("button");
  hush.type = "button";
  hush.textContent = "Chut";
  buttons.append(more, hush);
  bubble.append(text, buttons);
  parent.append(bird, cry, bubble);

  const head = bird.querySelector<SVGGElement>(".head");
  const pupil = bird.querySelector<SVGCircleElement>(".pupil");
  const stillness = matchMedia("(prefers-reduced-motion: reduce)");

  const position = new Vector3();
  const origin = new Vector3();
  const projected = new Vector3();
  const pointer = { x: innerWidth * 0.6, y: innerHeight * 0.4 };
  let act: Act | undefined;
  let stop: Stop | undefined;
  let ahead: Stop[] = [];
  let flight = 1; // avancée du vol, de 0 à 1
  let flightSeconds = 1;
  let waiting = 0;
  let topic = 0;
  let asleep = false;
  let muted = false;
  let over = false; // tête tournée vers l'arrière
  let line: Line | undefined;
  let cryTimer = 0;
  let talkTimer = 0;
  let bubbleTimer = 0;

  const isFlying = () => flight < 1;

  const sleep = (value: boolean) => {
    asleep = value;
    bird.classList.toggle("asleep", value);
  };

  const closeBubble = () => {
    clearTimeout(cryTimer);
    clearTimeout(bubbleTimer);
    bubble.hidden = true;
    bird.classList.remove("talking");
  };

  /** Jamais pendant qu'on lit ou qu'on s'en sert. */
  const closeLater = () => {
    clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => {
      if (bubble.matches(":hover, :focus-within")) closeLater();
      else closeBubble();
    }, BUBBLE_MS);
  };

  const talk = (words: string, hasMore = false) => {
    text.textContent = words;
    more.hidden = !hasMore;
    bubble.hidden = false;
    bird.classList.add("talking");
    clearTimeout(talkTimer);
    talkTimer = window.setTimeout(() => bird.classList.remove("talking"), 900);
    closeLater();
  };

  /** Il crie dans le décor, puis sa bulle s'ouvre. */
  const speak = (next: Line) => {
    closeBubble();
    line = next;
    cry.classList.remove("on");
    void cry.offsetWidth; // relance l'animation
    cry.classList.add("on");
    bird.classList.add("talking");
    const hasMore = next.more !== undefined || next.open !== undefined;
    cryTimer = window.setTimeout(() => talk(next.text, hasMore), stillness.matches ? 0 : CRY_MS);
  };

  const land = () => {
    bird.classList.remove("flying");
    waiting = stop?.stay ?? 0;
    sleep(muted || stop?.asleep === true);
    if (!asleep && stop?.line) speak(stop.line);
  };

  const flyTo = (next: Stop) => {
    closeBubble();
    stop = next;
    if (position.distanceTo(next.at) < 0.05) {
      // déjà là : il ne fait pas semblant de décoller
      flight = 1;
      land();
      return;
    }
    sleep(false);
    origin.copy(position);
    flightSeconds = stillness.matches
      ? 0.001
      : Math.min(2.4, 0.9 + origin.distanceTo(next.at) * 0.07);
    flight = 0;
    bird.classList.add("flying");
  };

  const onPointer = (e: PointerEvent) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  };
  addEventListener("pointermove", onPointer);

  const blink = setInterval(() => {
    bird.classList.add("blink");
    setTimeout(() => bird.classList.remove("blink"), 130);
  }, 3700);

  bird.addEventListener("click", () => {
    if (isFlying() || !act) return;
    muted = false;
    sleep(false);
    ahead = []; // on lui parle : il reste là
    bird.classList.remove("hop");
    void bird.offsetWidth;
    bird.classList.add("hop");
    speak(act.chat[topic++ % act.chat.length] ?? act.chat[0]);
  });
  more.addEventListener("click", () => {
    if (line?.open) {
      closeBubble();
      line.open();
      return;
    }
    if (line?.more) talk(line.more);
    ahead = [];
    hush.focus();
  });
  hush.addEventListener("click", () => {
    muted = true;
    closeBubble();
    sleep(true);
    bird.focus();
  });

  return {
    play(next) {
      if (!next) {
        bird.hidden = true;
        closeBubble();
        stop = undefined;
        return;
      }
      act = next;
      topic = 0;
      bird.classList.toggle("hot", next.hot === true);
      bird.classList.toggle("night", next.night === true);
      if (next.from) position.copy(next.from);
      const [first, ...rest] = next.stops;
      ahead = rest;
      flyTo(first);
    },

    visit(next) {
      if (!stop) return;
      muted = false;
      ahead = [];
      flyTo(next);
    },

    tick(seconds, camera) {
      if (!stop) return;
      if (isFlying()) {
        flight = Math.min(1, flight + seconds / flightSeconds);
        const eased = flight * flight * (3 - 2 * flight);
        const arc = Math.min(2.2, origin.distanceTo(stop.at) * 0.16);
        position.lerpVectors(origin, stop.at, eased);
        position.y += Math.sin(Math.PI * eased) * arc;
        if (!isFlying()) land();
      } else if (ahead.length > 0) {
        waiting -= seconds;
        const next = waiting <= 0 ? ahead.shift() : undefined;
        if (next) flyTo(next);
      }

      const width = parent.clientWidth;
      const height = parent.clientHeight;
      const screenX = (p: Vector3) => ((projected.copy(p).project(camera).x + 1) / 2) * width;
      const x = screenX(position);
      const y = ((1 - projected.y) / 2) * height;
      const pixelsPerMetre =
        height /
        (2 * position.distanceTo(camera.position) * Math.tan(MathUtils.degToRad(camera.fov / 2)));
      const scale = Math.max(MIN_SCALE, (pixelsPerMetre * LENGTH_M) / DRAWING.length);
      // en vol il regarde où il va ; posé, seule sa tête suit la souris
      const facing = isFlying() && screenX(stop.at) < x ? -1 : 1;
      const top = y - DRAWING.height * scale;

      bird.style.transform =
        `translate(${x}px, ${y}px) scale(${scale * facing}, ${scale}) ` +
        `translate(${-DRAWING.feetX}px, ${-DRAWING.feetY}px)`;
      bird.hidden = false;

      if (!isFlying() && !asleep) {
        // le corps ne bouge pas : pour voir derrière, il regarde par-dessus son épaule
        const margin = over ? -30 : 60;
        over = pointer.x < x - margin;
        const look = Math.atan2(pointer.y - (top + 35 * scale), Math.abs(pointer.x - x) + 60);
        const tilt = MathUtils.clamp(look * 38, -20, over ? 12 : 24);
        if (head) head.style.transform = `scaleX(${over ? -1 : 1}) rotate(${tilt}deg)`;
        pupil?.setAttribute("cy", String(33 + MathUtils.clamp(look * 4, -3, 3)));
      }

      const side = over && !isFlying() ? -facing : facing;
      const cryX = x + side * 70 * scale - (side < 0 ? cry.offsetWidth : 0);
      cry.style.transform = `translate(${cryX}px, ${top - 34}px) rotate(${side * -7}deg)`;

      if (!bubble.hidden) {
        const beak = x + facing * DRAWING.headX * scale;
        const room = freeWidth(parent) - bubble.offsetWidth - 10;
        const left = MathUtils.clamp(beak - bubble.offsetWidth / 2, 10, Math.max(10, room));
        const bubbleTop = Math.max(8, top - bubble.offsetHeight - 12);
        bubble.style.transform = `translate(${left}px, ${bubbleTop}px)`;
        const tail = MathUtils.clamp(beak - left, 22, bubble.offsetWidth - 22);
        bubble.style.setProperty("--tail", `${tail}px`);
      }
    },

    dispose() {
      removeEventListener("pointermove", onPointer);
      clearInterval(blink);
      clearTimeout(cryTimer);
      clearTimeout(talkTimer);
      clearTimeout(bubbleTimer);
      bird.remove();
      cry.remove();
      bubble.remove();
    },
  };
}
