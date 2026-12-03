import { useEffect, useRef } from "react";
import type { SceneObject } from "./objects";
import { sketches } from "./sketches";

interface Props {
  object: SceneObject;
  onClose: () => void;
}

/** Une page du carnet de l'explorateur, sur un objet du décor. */
export function Notebook({ object, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: au clavier, Échap ferme déjà la page
    <dialog
      ref={dialog}
      className="notebook"
      aria-labelledby="notebook-title"
      onClose={onClose}
      onClick={(e) => {
        // la page remplit le dialogue : un clic sur lui-même est un clic dehors
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div>
        <figure>
          <svg viewBox="0 0 240 180" aria-hidden="true">
            {sketches[object.id]}
          </svg>
        </figure>
        <article>
          <h2 id="notebook-title">{object.name}</h2>
          <ul>
            {object.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          {object.fact && (
            <aside>
              <h3>Pour de vrai</h3>
              <p>{object.fact}</p>
              {object.sources.map(({ title, publisher, url }) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  {title} ({publisher})
                </a>
              ))}
            </aside>
          )}
        </article>
        <button type="button" aria-label="Fermer" onClick={() => dialog.current?.close()}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 3l14 14M17 3L3 17" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
