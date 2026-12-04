import { MathUtils, type PerspectiveCamera, Vector3 } from "three";
import type { Day } from "../day/day";
import { drawing } from "./drawing";
import "./gil.css";
import { duration, type Gesture, gestures, tiltAt } from "./gestures";
import { createPicker, helpFor, hesitations, nag, remarksFor, storiesFor } from "./lines";
import { button, createMenu } from "./menu";
import { isExhausted, type Kind, loadPrefs, maySpeak, type Prefs, savePrefs } from "./prefs";
import type { Act, Line, Stop } from "./script";
import { signalCaw, signals } from "./signals";

/** Écran étroit, comme dans `app.css` : la place manque, il parle moins. */
const narrow = matchMedia("(max-width: 50rem)");

/** Un corbeau pie mesure 46 à 50 cm : Gil garde sa vraie taille dans le décor. */
const LENGTH_M = 0.5;
/** Longueur du dessin, et position de ses pattes, en unités du SVG. */
const DRAWING = { length: 185, feetX: 104, feetY: 148, headX: 36, height: 150 };
/** Au loin, il reste assez grand pour être vu et touché. */
const MIN_SCALE = 0.26;
const CRY_MS = 800;
/** Une remarque se referme seule, après le temps de la lire. Une réponse reste. */
const readingMs = (words: string) => (narrow.matches ? 3500 : 6000) + words.length * 45;
/** Passages d'une réponse à l'autre avant qu'il y voie une hésitation. */
const SWAPS = 4;
/** Clics rapprochés : il s'ébouriffe, puis il va bouder. */
const CLICKS = { withinMs: 2500, ruffle: 4, sulk: 6 };
/** Entre la bulle et sa tête, et autour d'un repère du décor, en pixels. */
const GAP = 12;
const MARK = 14;
const SETTLE_SECONDS = 1.4;
const SULK_MS = 12_000;
/** Le menton haut. */
const SULKING_TILT = -14;
/** En mode Clippy, il revient à la charge. */
const NAG_MS = 6000;
/** Sans rien toucher devant l'écran flou. */
const LOST_MS = 10_000;

export interface Gil {
  /** Suit la journée. Sans scène à jouer, il n'est pas là, mais on peut l'appeler. */
  play(act: Act | undefined, day: Day): void;
  /** Il vole jusqu'à un objet du décor et en parle, puis reste là jusqu'à la scène suivante. */
  visit(stop: Stop): void;
  tick(seconds: number, camera: PerspectiveCamera): void;
  dispose(): void;
}

/** Bord droit disponible : le téléphone peut recouvrir une partie du décor. */
function freeWidth(layer: HTMLElement): number {
  const phone = document.querySelector(".phone")?.getBoundingClientRect();
  const area = layer.getBoundingClientRect();
  return phone && phone.left > area.left && phone.top < area.bottom - 1
    ? phone.left - area.left
    : area.width;
}

/** La pointe de la bulle : elle s'allonge quand la bulle monte. */
function addTail(element: HTMLElement): SVGPathElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "tail");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.append(path);
  element.append(svg);
  return path;
}

/** Relance une animation CSS déjà jouée. */
function replay(element: HTMLElement, name: string): void {
  element.classList.remove(name);
  void element.offsetWidth;
  element.classList.add(name);
}

/** Les tailles ne sont remesurées que si elles ont changé, pas à chaque image. */
function createSizes(...elements: HTMLElement[]) {
  const known = new Map<Element, { width: number; height: number }>();
  const observer = new ResizeObserver((changes) => {
    for (const { target } of changes) known.delete(target);
  });
  for (const element of elements) observer.observe(element, { box: "border-box" });
  return {
    of(element: HTMLElement) {
      let size = known.get(element);
      if (!size) {
        size = { width: element.offsetWidth, height: element.offsetHeight };
        known.set(element, size);
      }
      return size;
    },
    dispose: () => observer.disconnect(),
  };
}

export function createGil(parent: HTMLElement): Gil {
  const bird = document.createElement("button");
  bird.type = "button";
  bird.className = "gil";
  bird.hidden = true; // jusqu'à ce que sa place dans le décor soit connue
  bird.setAttribute("aria-controls", "gil-menu");
  bird.innerHTML = drawing;

  const cry = document.createElement("span");
  cry.className = "gil-cry";
  cry.setAttribute("aria-hidden", "true");

  const bubble = document.createElement("div");
  bubble.className = "gil-bubble";
  bubble.hidden = true;
  const text = document.createElement("p");
  text.setAttribute("role", "status");
  const buttons = document.createElement("div");
  const help = button("Aide-moi ici", () => answerHelp());
  help.className = "main";
  const more = button("Dis-m'en plus", () => {
    if (line?.open) {
      closeBubble();
      line.open();
      return;
    }
    if (line?.more) talk(line.more, { stays: true });
    (hush.offsetParent ? hush : close).focus();
  });
  const no = button("Non", () => {
    nextNag = performance.now() + NAG_MS;
    talk("Très bien. Je redemande dans cinq secondes.", { stays: true });
    bird.focus();
  });
  const quit = button("Quitter le mode Clippy", () => setClippy(false));
  const hush = button("Chut", () => {
    setPrefs({ silent: true });
    closeBubble();
  });
  hush.className = "hush";
  buttons.append(help, more, no, quit, hush);
  const close = button("×", () => closeBubble());
  close.className = "close";
  close.setAttribute("aria-label", "Fermer la bulle");
  bubble.append(text, buttons, close);

  const menu = createMenu({
    onHelp: () => answerHelp(),
    onChat: () => {
      const story = day && pick(storiesFor(day));
      if (story) speak(story, { stays: true });
    },
    onPrefs: (change) => setPrefs(change),
    onClippy: () => setClippy(!clippy),
  });

  const tails = new Map<HTMLElement, SVGPathElement>(
    [bubble, menu.element].map((element) => [element, addTail(element)]),
  );

  const call = button("Appeler Gil", () => answerHelp());
  call.className = "gil-call";
  call.hidden = true;

  parent.append(bird, menu.element, cry, call, bubble);
  const sizes = createSizes(parent, menu.element, cry, bubble);

  const head = bird.querySelector<SVGGElement>(".head");
  const pupil = bird.querySelector<SVGCircleElement>(".pupil");
  const stillness = matchMedia("(prefers-reduced-motion: reduce)");

  const position = new Vector3();
  const origin = new Vector3();
  const projected = new Vector3();
  const pointer = { x: innerWidth * 0.6, y: innerHeight * 0.4 };
  let day: Day | undefined;
  let act: Act | undefined;
  let home: Stop | undefined; // sa place dans la scène
  let stop: Stop | undefined; // là où il est, ou là où il va
  let flight = 1; // avancée du vol, de 0 à 1
  let flightSeconds = 1;
  let over = false; // tête tournée vers l'arrière
  let line: Line | undefined;

  let prefs = loadPrefs();
  const pick = createPicker();
  let clippy = false;
  let nags = 0;
  let nextNag = 0;

  let asleep = false;
  let dozing = false;
  let speaking = false;
  let sulking = false;
  let gesture: Gesture | undefined;
  let gestureStart = 0;

  let lastMove = performance.now();
  let bored = 0; // ce qu'il a déjà fait pour s'occuper depuis que rien ne bouge
  let missed = false; // une erreur vue en plein vol : il réagit une fois posé
  let offered = false; // une proposition d'aide par étape
  let swaps = 0;
  let lastChoice: Element | undefined;
  let clicks: number[] = [];

  /** Place de la bulle ouverte par rapport au bec, choisie une fois à son ouverture. */
  let spot: { dx: number; lift: number } | undefined;

  let cryTimer = 0;
  let letterTimer = 0;
  let talkTimer = 0;
  let bubbleTimer = 0;
  let ruffleTimer = 0;
  let sulkTimer = 0;

  const isFlying = () => flight < 1;
  /** Une page est ouverte devant le décor. */
  const isReading = () => document.querySelector("dialog[open], .day[inert], main.open") !== null;
  const isMenuOpen = () => !menu.element.hidden;
  const may = (kind: Kind) => day !== undefined && maySpeak(kind, day.step, prefs);

  /** Endormi ou non, d'après tout ce qui peut le tenir éveillé. */
  const settle = () => {
    const awake = speaking || sulking || clippy || isFlying() || isMenuOpen();
    asleep = !awake && (dozing || prefs.silent || act?.night === true);
    bird.classList.toggle("asleep", asleep);
    bird.classList.toggle("sulking", sulking && !isFlying());
    bird.setAttribute("aria-label", `Gil, le corbeau${prefs.silent ? ", se tait" : ""}`);
    bird.setAttribute("aria-expanded", String(isMenuOpen()));
  };

  const setPrefs = (change: Partial<Prefs>) => {
    prefs = { ...prefs, ...change };
    if (change.silent) clippy = false;
    savePrefs(prefs);
    menu.show(prefs, clippy, narrow.matches);
    settle();
  };

  const closeBubble = () => {
    clearTimeout(cryTimer);
    clearTimeout(bubbleTimer);
    speaking = false;
    // le bouton touché disparaît avec la bulle
    if (bubble.contains(document.activeElement) && !bird.hidden) bird.focus();
    bubble.hidden = true;
    bird.classList.remove("talking");
    settle();
  };

  const closeMenu = () => {
    if (menu.element.contains(document.activeElement)) bird.focus();
    menu.element.hidden = true;
    settle();
  };

  const openMenu = () => {
    closeBubble();
    menu.show(prefs, clippy, narrow.matches);
    menu.element.hidden = false;
    spot = undefined;
    settle();
  };

  /** Jamais pendant qu'on lit ou qu'on s'en sert. */
  const closeLater = (delay: number) => {
    clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => {
      if (isReading() || bubble.matches(":hover, :focus-within")) closeLater(delay);
      else closeBubble();
    }, delay);
  };

  /** La bulle monte ou se décale pour laisser voir les repères du décor et le récit. */
  const chooseSpot = (open: HTMLElement, beak: number, top: number) => {
    const area = parent.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = open;
    const right = Math.max(10, freeWidth(parent) - width - 10);
    const marks = [...parent.querySelectorAll(narrow.matches ? ".decor .landmark" : ".decor .mark")]
      .filter((mark) => mark instanceof HTMLElement && mark.offsetParent)
      .map((mark) => mark.getBoundingClientRect());
    const caption = document.querySelector(".caption")?.getBoundingClientRect();
    const links = document
      .querySelector(narrow.matches ? ".menu-button" : ".pages")
      ?.getBoundingClientRect();
    const highest = Math.max(0, top - height - GAP - 8);
    let best = { dx: -width / 2, lift: 0 };
    let lowest = Number.POSITIVE_INFINITY;
    for (let lift = 0; lift <= highest; lift += 12) {
      for (const share of [0.5, 0.3, 0.7, 0.1, 0.9]) {
        const x = MathUtils.clamp(beak - width * share, 10, right);
        const y = top - height - GAP - lift;
        const covers = (box: DOMRect, margin: number) =>
          box.right - area.x > x - margin &&
          box.left - area.x < x + width + margin &&
          box.bottom - area.y > y - margin &&
          box.top - area.y < y + height + margin;
        const hidden = marks.filter((mark) => covers(mark, MARK)).length;
        const cost =
          hidden * 300 +
          (caption && covers(caption, 0) ? 3000 : 0) +
          (links && covers(links, 0) ? 1500 : 0) +
          lift +
          Math.abs(share - 0.5) * 60;
        if (cost >= lowest) continue;
        lowest = cost;
        best = { dx: x - beak, lift };
      }
    }
    return best;
  };

  const drawTail = (open: HTMLElement, beak: number, lift: number) => {
    // la pointe part du bord de la bulle, même si le bec dépasse
    const base = MathUtils.clamp(beak, 26, open.offsetWidth - 26);
    const path = `M${base - 11} 0L${beak} ${GAP + lift}L${base + 11} 0`;
    tails.get(open)?.setAttribute("d", path);
  };

  /** Un bruit écrit dans le décor, près de sa tête. */
  const letter = (sound: string, ms = 950) => {
    clearTimeout(letterTimer);
    cry.textContent = sound;
    cry.style.animationDuration = `${ms}ms`;
    replay(cry, "on");
    letterTimer = window.setTimeout(() => cry.classList.remove("on"), ms);
  };

  interface Manner {
    /** On lui a demandé : la bulle attend qu'on la ferme. */
    stays?: boolean;
    /** Il propose son aide. */
    offer?: boolean;
  }

  const talk = (words: string, { stays = false, offer = false }: Manner, hasMore = false) => {
    text.textContent = words;
    more.hidden = !hasMore;
    help.hidden = !offer;
    no.hidden = !clippy || !offer;
    quit.hidden = !clippy;
    hush.hidden = clippy;
    bubble.hidden = false;
    spot = undefined;
    bubble.classList.toggle("away", !stop);
    if (!stop) bubble.style.transform = "";
    bird.classList.add("talking");
    clearTimeout(talkTimer);
    talkTimer = window.setTimeout(() => bird.classList.remove("talking"), 900);
    clearTimeout(bubbleTimer);
    if (!stays) closeLater(readingMs(words));
  };

  /** Il crie dans le décor, puis sa bulle s'ouvre. */
  const speak = (next: Line, manner: Manner = {}) => {
    closeBubble();
    closeMenu();
    gesture = undefined;
    line = next;
    speaking = true;
    settle();
    const hasMore = next.more !== undefined || next.open !== undefined;
    if (stillness.matches || !stop) {
      talk(next.text, manner, hasMore);
      return;
    }
    signalCaw();
    letter("Kraa !");
    bird.classList.add("talking");
    cryTimer = window.setTimeout(() => talk(next.text, manner, hasMore), CRY_MS);
  };

  const answerHelp = () => {
    if (!day) return;
    nextNag = performance.now() + 3 * NAG_MS;
    speak({ text: helpFor(day) }, { stays: true });
  };

  const setClippy = (on: boolean) => {
    clippy = on;
    nags = 0;
    nextNag = performance.now() + NAG_MS;
    speak({
      text: on ? "D'accord. On va le regretter tous les deux." : "Merci. N'en parlons plus.",
    });
  };

  const insist = (step: Day["step"]) => {
    nextNag = performance.now() + NAG_MS;
    replay(bird, "hop");
    speak({ text: nag(step, nags++) }, { stays: true, offer: true });
  };

  const land = () => {
    bird.classList.remove("flying");
    settle();
    if (stop?.line) speak(stop.line);
    else if (missed) makeGesture(gestures.shade);
    missed = false;
  };

  const flyTo = (next: Stop) => {
    closeBubble();
    closeMenu();
    gesture = undefined;
    missed = false;
    stop = next;
    if (position.distanceTo(next.at) < 0.05) {
      // déjà là : il ne fait pas semblant de décoller
      flight = 1;
      land();
      return;
    }
    origin.copy(position);
    flightSeconds = stillness.matches
      ? 0.001
      : Math.min(2.4, 0.9 + origin.distanceTo(next.at) * 0.07);
    flight = 0;
    settle();
    bird.classList.add("flying");
  };

  const makeGesture = (next: Gesture) => {
    gesture = next;
    gestureStart = performance.now();
    letter(next.sound, duration(next) * 1000);
  };

  const ruffle = () => {
    closeBubble();
    closeMenu();
    signalCaw();
    letter("KRAAA !", 1000);
    replay(bird, "ruffled");
    clearTimeout(ruffleTimer);
    ruffleTimer = window.setTimeout(() => bird.classList.remove("ruffled"), 1000);
  };

  const stopSulking = () => {
    clearTimeout(sulkTimer);
    sulking = false;
    settle();
  };

  /** Une fois calmé, il reprend sa place. Jamais pendant qu'on lui parle. */
  const comeBack = () => {
    if (speaking || isMenuOpen() || isReading()) {
      sulkTimer = window.setTimeout(comeBack, 3000);
      return;
    }
    stopSulking();
    if (home) flyTo({ at: home.at });
  };

  const sulk = () => {
    if (!home) return;
    sulking = true;
    flyTo({ at: act?.sulkAt ?? home.at });
    clearTimeout(sulkTimer);
    sulkTimer = window.setTimeout(comeBack, SULK_MS);
  };

  /** On ne sait pas quoi répondre : il regarde une réponse, puis l'autre, et propose de comparer. */
  const hesitate = () => {
    offered = true;
    makeGesture(gestures.compare);
    const offer = may("help") && pick(hesitations);
    if (!offer) return;
    speaking = true; // rien d'autre ne commence pendant le geste
    cryTimer = window.setTimeout(
      () => speak(offer, { offer: true }),
      duration(gestures.compare) * 1000,
    );
  };

  /** Ce qu'il fait quand plus rien ne bouge, et au bout de combien de secondes. */
  const pastimes: [seconds: number, start: () => void][] = [
    [
      8,
      () => {
        if (!offered && document.querySelector(".phone .choice")) hesitate();
        else makeGesture(gestures.wonder);
      },
    ],
    [
      14,
      () => {
        const story = day && may("story") && pick(storiesFor(day));
        if (story) speak(story);
      },
    ],
    [20, () => makeGesture(gestures.tap)],
    [30, () => makeGesture(gestures.tap)],
    [
      50,
      () => {
        dozing = true;
        settle();
      },
    ],
  ];

  const live = setInterval(() => {
    const now = performance.now();
    const step = day?.step;
    const busy =
      document.hidden ||
      !stop ||
      isFlying() ||
      isMenuOpen() ||
      sulking ||
      isReading() ||
      // un test de réflexes se passe dans le calme
      document.querySelector(".pad.waiting, .pad.go");
    if (step === "blurred" && !busy && !speaking && !prefs.silent) {
      // perdu devant l'écran flou : il montre l'ombre, sans un mot de plus
      if (now - lastMove < LOST_MS) return;
      lastMove = now;
      makeGesture(gestures.shade);
    } else if (!step || busy || isExhausted(step)) {
      lastMove = now;
    } else if (clippy) {
      // sauf si on est en train de viser un de ses boutons
      const aiming = bubble.matches(":hover, :focus-within") && now - lastMove < 3000;
      if (now > nextNag && !aiming) insist(step);
    } else if (speaking || asleep) {
      lastMove = now;
    } else {
      const [seconds, start] = pastimes[bored] ?? [Number.POSITIVE_INFINITY, () => {}];
      if (now - lastMove < seconds * 1000) return;
      bored++;
      start();
    }
  }, 500);

  const blink = setInterval(() => {
    bird.classList.add("blink");
    setTimeout(() => bird.classList.remove("blink"), 130);
  }, 3700);

  const listening = new AbortController();
  const listen = { signal: listening.signal };

  const onActivity = () => {
    lastMove = performance.now();
    bored = 0;
    if (!dozing) return;
    dozing = false;
    settle();
  };
  const onPointer = (e: PointerEvent) => {
    // le décor bouge sous une souris immobile : le navigateur annonce quand même un mouvement
    if (e.clientX === pointer.x && e.clientY === pointer.y && e.type === "pointermove") return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    onActivity();
  };
  addEventListener("pointermove", onPointer, listen);
  addEventListener(
    "resize",
    () => {
      spot = undefined;
    },
    listen,
  );
  addEventListener(
    "pointerdown",
    (e) => {
      onPointer(e);
      const target = e.target as Node;
      if (isMenuOpen() && !menu.element.contains(target) && !bird.contains(target)) closeMenu();
    },
    listen,
  );
  addEventListener(
    "keydown",
    (e) => {
      onActivity();
      if (e.key !== "Escape") return;
      closeMenu();
      closeBubble();
    },
    listen,
  );

  /** La souris ou le clavier va d'une réponse à l'autre. */
  const onChoice = (e: Event) => {
    const choice = e.target instanceof Element && e.target.closest(".choice");
    if (!choice || choice === lastChoice) return;
    lastChoice = choice;
    swaps++;
    if (swaps < SWAPS || offered || clippy || asleep || speaking || isFlying() || !stop) return;
    hesitate();
  };
  addEventListener("pointerover", onChoice, listen);
  addEventListener("focusin", onChoice, listen);

  signals.addEventListener(
    "mistake",
    () => {
      if (!stop || prefs.silent) return;
      if (isFlying()) missed = true;
      else makeGesture(gestures.shade);
    },
    listen,
  );

  bird.addEventListener("click", () => {
    if (isFlying() || !day) return;
    const now = performance.now();
    clicks = [...clicks.filter((t) => now - t < CLICKS.withinMs), now];
    if (sulking) {
      // on vient le chercher : il répond
      clicks = [];
      sulking = false;
      openMenu();
    } else if (clicks.length >= CLICKS.sulk && !isExhausted(day.step)) {
      clicks = [];
      sulk();
    } else if (clicks.length >= CLICKS.ruffle) ruffle();
    else if (isMenuOpen()) closeMenu();
    else openMenu();
  });

  return {
    play(next, today) {
      const sameScene = next === act;
      const samePlace = sameScene || (next !== undefined && !next.from && next.at === act?.at);
      if (sameScene && today.step === day?.step) {
        day = today;
        return;
      }
      day = today;
      act = next;
      offered = false;
      swaps = 0;
      lastChoice = undefined;
      gesture = undefined;
      closeBubble();
      closeMenu();
      onActivity();
      call.hidden = next !== undefined;
      if (!next) {
        stopSulking();
        bird.hidden = true;
        stop = undefined;
        home = undefined;
        return;
      }
      // sur téléphone, un mot en arrivant quelque part suffit, sauf si on le veut bavard
      const brief = narrow.matches && samePlace && !may("story");
      const remark = may("remark") && !brief ? pick(remarksFor(today)) : undefined;
      if (sameScene && stop && !sulking) {
        // même endroit, étape suivante : il commente sans bouger
        if (isFlying()) stop = { ...stop, line: remark };
        else if (remark) speak(remark);
        return;
      }
      stopSulking();
      bird.classList.toggle("hot", next.hot === true);
      bird.classList.toggle("night", next.night === true);
      if (next.from) position.copy(next.from);
      home = { at: next.at, line: remark };
      if (next.from === next.at) {
        // déjà posé : il laisse regarder le décor avant de parler
        stop = home;
        origin.copy(next.at);
        flightSeconds = stillness.matches ? 0.001 : SETTLE_SECONDS;
        flight = 0;
        bird.classList.remove("flying");
        settle();
        return;
      }
      flyTo(home);
    },

    visit(next) {
      if (!stop) return;
      stopSulking();
      home = next;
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
      }

      const { width, height } = sizes.of(parent);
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
      bird.style.setProperty("--scale", scale.toFixed(2));
      bird.hidden = false;

      if (!isFlying() && !asleep) {
        const elapsed = (performance.now() - gestureStart) / 1000;
        const posed = gesture && tiltAt(gesture, elapsed, stillness.matches);
        if (gesture && posed === undefined) gesture = undefined;
        // le corps ne bouge pas : pour voir derrière, il regarde par-dessus son épaule
        const margin = over ? -30 : 60;
        over = sulking || (posed === undefined && pointer.x < x - margin);
        const look = Math.atan2(pointer.y - (top + 35 * scale), Math.abs(pointer.x - x) + 60);
        const tilt = sulking
          ? SULKING_TILT
          : (posed ?? MathUtils.clamp(look * 38, -20, over ? 12 : 24));
        if (head) head.style.transform = `scaleX(${over ? -1 : 1}) rotate(${tilt}deg)`;
        pupil?.setAttribute("cy", String(33 + MathUtils.clamp(look * 4, -3, 3)));
      }

      const side = over && !isFlying() ? -facing : facing;
      const cryX = x + side * 70 * scale - (side < 0 ? sizes.of(cry).width : 0);
      cry.style.transform = `translate(${cryX}px, ${top - 34}px) rotate(${side * -7}deg)`;

      const open = isMenuOpen() ? menu.element : bubble;
      if (!open.hidden) {
        const beak = x + facing * DRAWING.headX * scale;
        if (!spot) {
          spot = chooseSpot(open, beak, top);
          drawTail(open, -spot.dx, spot.lift);
        }
        const openTop = Math.max(8, top - sizes.of(open).height - GAP - spot.lift);
        const openLeft = Math.min(beak + spot.dx, width - sizes.of(open).width - 10);
        open.style.transform = `translate(${Math.max(10, openLeft)}px, ${openTop}px)`;
      }
    },

    dispose() {
      listening.abort();
      sizes.dispose();
      clearInterval(live);
      clearInterval(blink);
      for (const timer of [cryTimer, letterTimer, talkTimer, bubbleTimer, ruffleTimer, sulkTimer])
        clearTimeout(timer);
      for (const element of [bird, menu.element, cry, call, bubble]) element.remove();
    },
  };
}
