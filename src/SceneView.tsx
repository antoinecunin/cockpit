import { useEffect, useRef } from "react";
import type { SceneHandle } from "./scene/createScene";

/** Le décor en 3D. Sans lui (appareil trop ancien), l'outil reste utilisable. */
export function SceneView({ hour }: { hour: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const scene = useRef<SceneHandle>(undefined);
  const latestHour = useRef(hour);

  useEffect(() => {
    latestHour.current = hour;
    scene.current?.setHour(hour);
  }, [hour]);

  useEffect(() => {
    const parent = holder.current;
    if (!parent) return;
    const canvas = document.createElement("canvas");
    parent.append(canvas);
    let closed = false;

    import("./scene/createScene")
      .then(({ createScene }) => createScene(canvas, { hour: latestHour.current }))
      .then((handle) => {
        if (closed) {
          handle.dispose();
          return;
        }
        handle.setHour(latestHour.current);
        scene.current = handle;
        parent.dataset.ready = "true";
      })
      .catch((error: unknown) => console.warn("Décor indisponible :", error));

    return () => {
      closed = true;
      scene.current?.dispose();
      scene.current = undefined;
      delete parent.dataset.ready;
      canvas.remove();
    };
  }, []);

  return <div className="scene" ref={holder} aria-hidden="true" />;
}
