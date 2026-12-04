import { useEffect, useRef, useState } from "react";

const TRIES = 3;
/** Personne ne réagit plus vite : il a touché au hasard. */
const FASTEST_MS = 100;

/** Le test ne compte pas si on ne veut pas le faire. */
export const SKIP = "Passer le test";

type Phase = "ready" | "waiting" | "go" | "early";

interface Props {
  title: string;
  /** Ce qu'on dit du résultat. */
  note: string;
  action: string;
  onDone: (median?: number) => void;
}

/** Test de vigilance inspiré du PVT : toucher dès que l'écran devient jaune, trois fois. */
export function Reflex({ title, note, action, onDone }: Props) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [times, setTimes] = useState<number[]>([]);
  const shownAt = useRef(0);
  const last = times.at(-1);
  const done = times.length === TRIES;

  useEffect(() => {
    if (phase !== "waiting") return;
    const delay = 1200 + Math.random() * 2300;
    const timer = setTimeout(() => setPhase("go"), delay);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === "go") shownAt.current = performance.now();
  }, [phase]);

  const touch = () => {
    if (phase === "waiting") setPhase("early");
    else if (phase === "go") {
      const time = Math.round(performance.now() - shownAt.current);
      if (time < FASTEST_MS) return setPhase("early");
      setTimes([...times, time]);
      setPhase("ready");
    } else setPhase("waiting");
  };

  if (done) {
    const median = [...times].sort((a, b) => a - b)[1] ?? 0;
    return (
      <>
        <h2>{median} ms</h2>
        <p>pour réagir. {note}</p>
        <button type="button" onClick={() => onDone(median)}>
          {action}
        </button>
      </>
    );
  }

  const label = {
    ready: last === undefined ? "Commencer" : `${last} ms. Encore`,
    waiting: "Attendez…",
    go: "Touchez !",
    early: "Trop tôt. Recommencer",
  }[phase];

  return (
    <>
      <h2>{title}</h2>
      <p>Touchez dès que le bouton devient jaune. Trois fois.</p>
      <button type="button" className={`pad ${phase}`} onClick={touch}>
        {label}
      </button>
      <button type="button" className="quiet" onClick={() => onDone()}>
        {SKIP}
      </button>
    </>
  );
}
