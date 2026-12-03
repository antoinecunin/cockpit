import { useEffect, useRef } from "react";

interface Props {
  /** Heure du décor. */
  hour: number;
  /** Numéro du moment de la journée, que Gil commente. */
  moment: number;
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
    const scene = await createScene(canvas, { hour: first.hour, onFrame: gil.tick });
    let playing: number | undefined;
    return {
      show({ hour, moment }) {
        scene.setHour(hour);
        if (moment !== playing) gil.play(acts[moment] ?? acts[0]);
        playing = moment;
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
export function SceneView({ hour, moment }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const live = useRef<Live>(undefined);
  const latest = useRef<Props>({ hour, moment });

  useEffect(() => {
    latest.current = { hour, moment };
    live.current?.show(latest.current);
  }, [hour, moment]);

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
