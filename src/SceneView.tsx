import { useEffect, useRef, useState } from "react";
import type { Day } from "./day/day";
import type { Decor } from "./decor/createDecor";
import { Notebook } from "./decor/Notebook";
import type { SceneObject } from "./decor/objects";
import type { ActName } from "./gil/script";
import { download, hideLoader, keepSketch, walkTo } from "./loader/loader";
import type { View } from "./scene/createScene";

interface Props {
  view: View;
  /** Ce que joue Gil. */
  act: ActName | undefined;
  /** Les choix du visiteur, que Gil commente. */
  day: Day;
  /** Une page est ouverte devant le décor : il s'arrête. */
  paused: boolean;
}

interface Live {
  firstImage: Promise<void>;
  show(props: Props): void;
  focus(object: SceneObject): void;
  dispose(): void;
}

/** Durée du fondu dans `app.css`, avec un peu de marge. */
const FADE_MS = 700;
const MODEL = "/modeles/explorateur.glb";

/** Laisse le navigateur afficher la page avant un long calcul. */
const painted = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));

async function start(
  canvas: HTMLCanvasElement,
  layer: HTMLElement,
  first: Props,
  open: (object: SceneObject) => void,
): Promise<Live> {
  let code = 0;
  let model = 0;
  const progress = () => walkTo(0.1 + code * 0.2 + model * 0.4);
  progress();
  const [[{ createScene }, { createDecor }, { createGil }, { acts }, { serve }], file] =
    await Promise.all([
      Promise.all([
        import("./scene/createScene"),
        import("./decor/createDecor"),
        import("./gil/createGil"),
        import("./gil/script"),
        import("./loader/model"),
      ]).then((modules) => {
        code = 1;
        progress();
        return modules;
      }),
      download(MODEL, (share) => {
        model = share;
        progress();
      }),
    ]);
  const modelUrl = URL.createObjectURL(file);
  walkTo(0.85);
  await painted();

  const gil = createGil(layer);
  try {
    let decor: Decor | undefined;
    let stopped = false;
    let frames = 0;
    let drawn = () => {};
    const firstImage = new Promise<void>((done) => {
      drawn = done;
    });
    serve(MODEL, modelUrl);
    const scene = await createScene(canvas, {
      view: first.view,
      onFrame(seconds, camera) {
        decor?.tick();
        gil.tick(seconds, camera);
        // la première image, la plus longue à préparer, est dessinée après cet appel
        if (++frames === 3) drawn();
      },
    });
    const spots = createDecor(layer, scene, { visit: gil.visit, open });
    decor = spots;
    walkTo(1);
    return {
      firstImage,
      show({ view, act, day, paused }) {
        if (paused !== stopped) scene.pause(paused);
        stopped = paused;
        scene.show(view);
        spots.show(view);
        gil.play(act && acts[act], day);
      },
      focus: spots.focus,
      dispose() {
        scene.dispose();
        spots.dispose();
        gil.dispose();
      },
    };
  } catch (error) {
    gil.dispose();
    throw error;
  } finally {
    serve(MODEL);
    URL.revokeObjectURL(modelUrl);
  }
}

/** Le décor en 3D et Gil. Sans eux (appareil trop ancien), l'outil reste utilisable. */
export function SceneView({ view, act, day, paused }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const live = useRef<Live>(undefined);
  const latest = useRef<Props>({ view, act, day, paused });
  const [opened, setOpened] = useState<SceneObject>();

  useEffect(() => {
    latest.current = { view, act, day, paused };
    live.current?.show(latest.current);
  }, [view, act, day, paused]);

  useEffect(() => {
    const parent = holder.current;
    if (!parent) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    parent.append(canvas);
    let closed = false;

    start(canvas, parent, latest.current, setOpened)
      .then(async (started) => {
        if (closed) {
          started.dispose();
          return;
        }
        live.current = started;
        started.show(latest.current);
        await started.firstImage;
        if (closed) return;
        parent.dataset.ready = "true";
        setTimeout(hideLoader, FADE_MS);
      })
      .catch((error: unknown) => {
        console.warn("Décor indisponible :", error);
        if (!closed) keepSketch();
      });

    return () => {
      closed = true;
      live.current?.dispose();
      live.current = undefined;
      delete parent.dataset.ready;
      canvas.remove();
    };
  }, []);

  const close = () => {
    setOpened(undefined);
    if (opened) live.current?.focus(opened);
  };
  return (
    <>
      <div className="scene" ref={holder} />
      {opened && <Notebook object={opened} onClose={close} />}
    </>
  );
}
