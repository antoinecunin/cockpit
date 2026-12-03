import { useEffect, useRef } from "react";
import type { ActName } from "./gil/script";
import type { View } from "./scene/createScene";

interface Props {
  view: View;
  /** Ce que joue Gil. */
  act: ActName | undefined;
}

interface Live {
  show(props: Props): void;
  dispose(): void;
}

async function start(canvas: HTMLCanvasElement, layer: HTMLElement, first: Props): Promise<Live> {
  const [{ createScene }, { createGil }, { acts }] = await Promise.all([
    import("./scene/createScene"),
    import("./gil/createGil"),
    import("./gil/script"),
  ]);
  const gil = createGil(layer);
  try {
    const scene = await createScene(canvas, { view: first.view, onFrame: gil.tick });
    let playing: ActName | "none" = "none";
    return {
      show({ view, act }) {
        scene.show(view);
        if (act !== playing) gil.play(act && acts[act]);
        playing = act ?? "none";
      },
      dispose() {
        scene.dispose();
        gil.dispose();
      },
    };
  } catch (error) {
    gil.dispose();
    throw error;
  }
}

/** Le décor en 3D et Gil. Sans eux (appareil trop ancien), l'outil reste utilisable. */
export function SceneView({ view, act }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const live = useRef<Live>(undefined);
  const latest = useRef<Props>({ view, act });

  useEffect(() => {
    latest.current = { view, act };
    live.current?.show(latest.current);
  }, [view, act]);

  useEffect(() => {
    const parent = holder.current;
    if (!parent) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    parent.append(canvas);
    let closed = false;

    start(canvas, parent, latest.current)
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

  return <div className="scene" ref={holder} />;
}
