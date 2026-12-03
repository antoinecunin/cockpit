import { useEffect, useRef, useState } from "react";
import type { Day } from "./day/day";
import type { Decor } from "./decor/createDecor";
import { Notebook } from "./decor/Notebook";
import type { SceneObject } from "./decor/objects";
import type { ActName } from "./gil/script";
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
  show(props: Props): void;
  focus(object: SceneObject): void;
  dispose(): void;
}

async function start(
  canvas: HTMLCanvasElement,
  layer: HTMLElement,
  first: Props,
  open: (object: SceneObject) => void,
): Promise<Live> {
  const [{ createScene }, { createDecor }, { createGil }, { acts }] = await Promise.all([
    import("./scene/createScene"),
    import("./decor/createDecor"),
    import("./gil/createGil"),
    import("./gil/script"),
  ]);
  const gil = createGil(layer);
  try {
    let decor: Decor | undefined;
    let stopped = false;
    const scene = await createScene(canvas, {
      view: first.view,
      onFrame(seconds, camera) {
        decor?.tick();
        gil.tick(seconds, camera);
      },
    });
    const spots = createDecor(layer, scene, { visit: gil.visit, open });
    decor = spots;
    return {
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
      .then((started) => {
        if (closed) {
          started.dispose();
          return;
        }
        live.current = started;
        started.show(latest.current);
        parent.dataset.ready = "true";
      })
      .catch((error: unknown) => console.warn("Décor indisponible :", error));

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
