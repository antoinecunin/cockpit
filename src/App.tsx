import { type Dispatch, type SetStateAction, useEffect, useRef } from "react";
import { advance, type Choices, type Day, goTo, type Step, steps } from "./day/day";
import { Screen } from "./day/Screen";
import { story } from "./day/story";
import { actOf, travelOf, viewOf } from "./day/view";
import { SceneView } from "./SceneView";

const chapters: { label: string; from: Step }[] = [
  { label: "Matin", from: "dawn" },
  { label: "Sortie", from: "walk" },
  { label: "Après-midi", from: "pump" },
  { label: "Soir", from: "evening" },
  { label: "Nuit", from: "snake" },
  { label: "Jour 38", from: "sunrise" },
];

interface Props {
  day: Day;
  setDay: Dispatch<SetStateAction<Day>>;
  /** Une page est ouverte devant la journée. */
  paused: boolean;
}

/** La journée à jouer. */
export function App({ day, setDay, paused }: Props) {
  const { title, text } = story(day);
  const position = steps.indexOf(day.step);
  const chapter = chapters.findLast((c) => steps.indexOf(c.from) <= position);
  const next = (choices?: Choices) => setDay((d) => advance(d, choices));

  // un trajet se termine tout seul ; sans animations, c'est le visiteur qui avance
  const trip = useRef<{ step?: Step; left: number }>({ left: 0 });
  useEffect(() => {
    const seconds = travelOf(day.step);
    if (trip.current.step !== day.step) {
      trip.current = { step: day.step, left: (seconds ?? 0) * 1000 };
    }
    if (paused || seconds === undefined) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const started = performance.now();
    const timer = setTimeout(
      () => setDay((d) => (d.step === day.step ? advance(d) : d)),
      trip.current.left,
    );
    return () => {
      clearTimeout(timer);
      trip.current.left = Math.max(1, trip.current.left - (performance.now() - started));
    };
  }, [day.step, paused, setDay]);

  return (
    <main>
      <SceneView view={viewOf(day)} act={actOf(day)} day={day} paused={paused} />
      <div className="corner">
        <header className="caption" aria-live="polite">
          {day.step === "dawn" && <p className="name">Cockpit</p>}
          <h1>{title}</h1>
          <p>{text}</p>
        </header>
        <nav className="pages" aria-label="En savoir plus">
          <a href="#capteur">Son capteur</a>
          <a href="#equipe">Son équipe</a>
          <a href="#sources">Tiré du réel</a>
        </nav>
      </div>
      <section className="phone" aria-label="Outil de l'explorateur">
        <Screen day={day} onNext={next} />
      </section>
      <nav className="hours" aria-label="Moments de la journée">
        {chapters.map((c) => (
          <button
            key={c.from}
            type="button"
            aria-pressed={c === chapter}
            onClick={() => setDay(goTo(day, c.from))}
          >
            {c.label}
          </button>
        ))}
      </nav>
    </main>
  );
}
