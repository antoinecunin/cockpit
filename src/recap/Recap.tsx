import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type Day, isTomorrow } from "../day/day";
import { epilogue, eve, nextLabel } from "../day/epilogue";
import { boardOf, inWords, whatIf } from "./board";
import { drawBoard } from "./draw";
import "./recap.css";

/** Adresse mise dans le QR code. En local il ne mènerait nulle part, sauf `?qr` pour l'essayer. */
function siteUrl(): string | undefined {
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
  return local && !new URLSearchParams(location.search).has("qr") ? undefined : location.origin;
}

/** La planche dessinée, sous forme d'adresse d'image. `null` si le navigateur n'a pas pu. */
function useBoardImage(day: Day): string | null | undefined {
  const [image, setImage] = useState<string | null>();
  useEffect(() => {
    const narrow = matchMedia("(max-width: 50rem)");
    let latest = 0;
    let made = "";
    const draw = async () => {
      const turn = ++latest;
      const blob = await drawBoard(boardOf(day), { narrow: narrow.matches, url: siteUrl() }).catch(
        (error: unknown) => {
          console.warn("Planche indisponible :", error);
          return undefined;
        },
      );
      if (turn !== latest) return;
      URL.revokeObjectURL(made);
      made = blob ? URL.createObjectURL(blob) : "";
      setImage(made || null);
    };
    void draw();
    narrow.addEventListener("change", draw);
    return () => {
      latest = -1;
      narrow.removeEventListener("change", draw);
      URL.revokeObjectURL(made);
    };
  }, [day]);
  return image;
}

interface Props {
  day: Day;
  onNext: () => void;
}

/** Fin d'un jour : la planche à garder, puis le lendemain à vivre, ou l'envie de recommencer. */
export function Recap({ day, onNext }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useBoardImage(day);
  const words = inWords(boardOf(day));
  const over = isTomorrow(day);
  const { title, text, lesson } = epilogue(day);
  return (
    <>
      <h2>{over ? title : "Et demain ?"}</h2>
      <p>{over ? text : eve(day)}</p>
      {over && <p className="lesson">{lesson}</p>}
      {image === null ? (
        <p className="board-words">{words}</p>
      ) : (
        <button
          type="button"
          className={over ? "board-open" : "board-open second"}
          disabled={!image}
          onClick={() => dialog.current?.showModal()}
        >
          {image && <img src={image} alt="" />}
          {over ? "Voir mes deux jours en BD" : "Voir ma journée en BD"}
        </button>
      )}
      {over ? (
        <>
          <p className="what-if">{whatIf(day)} La prochaine fois, le vent aussi peut changer.</p>
          <button type="button" className="replay" onClick={onNext}>
            {nextLabel(day)}
          </button>
        </>
      ) : (
        <button type="button" onClick={onNext}>
          {nextLabel(day)}
        </button>
      )}
      {image &&
        createPortal(
          // biome-ignore lint/a11y/useKeyWithClickEvents: au clavier, Échap et « Fermer » font la même chose
          <dialog
            ref={dialog}
            className="board"
            aria-label={over ? "Mes deux jours en BD" : "Ma journée en BD"}
            onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
          >
            <img src={image} alt={words} />
            <p>
              <a href={image} download="ma-journee-au-namib.png">
                Télécharger ma planche
              </a>
              <button type="button" onClick={() => dialog.current?.close()}>
                Fermer
              </button>
            </p>
          </dialog>,
          document.body,
        )}
    </>
  );
}
