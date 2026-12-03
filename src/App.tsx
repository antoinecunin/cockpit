import { type Dispatch, type SetStateAction, useEffect } from "react";
import { advance, type Choices, type Day, goTo, type Step, steps } from "./day/day";
import { Screen } from "./day/Screen";
import { story } from "./day/story";
import { actOf, travel, viewOf } from "./day/view";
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
}

/** La journée à jouer. */
export function App({ day, setDay }: Props) {
  const { title, text } = story(day);
  const position = steps.indexOf(day.step);
  const chapter = chapters.findLast((c) => steps.indexOf(c.from) <= position);
  const next = (choices?: Choices) => setDay((d) => advance(d, choices));

  // un trajet se termine tout seul ; sans animations, c'est le visiteur qui avance
  useEffect(() => {
    const seconds = travel[day.step];
    if (seconds === undefined || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(
      () => setDay((d) => (d.step === day.step ? advance(d) : d)),
      seconds * 1000,
    );
    return () => clearTimeout(timer);
  }, [day.step, setDay]);

  return (
    <main>
      <SceneView view={viewOf(day)} act={actOf(day)} day={day} />
      <div className="corner">
        <header className="caption" aria-live="polite">
          <h1>{title}</h1>
          <p>{text}</p>
        </header>
        <nav className="pages" aria-label="En savoir plus">
          <a href="#capteur">Son capteur</a>
          <a href="#equipe">Son équipe</a>
          <a href="#sources">Vrai ou inventé ?</a>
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
