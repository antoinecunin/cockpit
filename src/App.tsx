import { type Dispatch, type SetStateAction, useEffect, useRef, useState } from "react";
import { advance, type Choices, type Day, goTo, type Step, steps } from "./day/day";
import { Screen } from "./day/Screen";
import { story } from "./day/story";
import { actOf, travelOf, viewOf } from "./day/view";
import { SceneView } from "./SceneView";
import { useSound } from "./sound/useSound";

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
  // sur téléphone, les chapitres et les pages se rangent derrière un bouton
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  // sur grand écran, les chapitres sont des raccourcis : repliés tant qu'on ne les demande pas
  const [jumping, setJumping] = useState(false);
  const jump = useRef<HTMLButtonElement>(null);
  const closeMenu = () => {
    setOpen(false);
    menu.current?.focus();
  };
  // téléphone tourné : le bouton qui ferme le menu n'est plus là
  useEffect(() => {
    const narrow = matchMedia("(max-width: 50rem)");
    const close = () => setOpen(false);
    narrow.addEventListener("change", close);
    return () => narrow.removeEventListener("change", close);
  }, []);
  const sound = useSound(day, paused || open);
  const next = (choices?: Choices) => setDay((d) => advance(d, choices));

  // un trajet se termine tout seul ; sans animations, c'est le visiteur qui avance
  const trip = useRef<{ step?: Step; left: number }>({ left: 0 });
  useEffect(() => {
    const seconds = travelOf(day.step);
    if (trip.current.step !== day.step) {
      trip.current = { step: day.step, left: (seconds ?? 0) * 1000 };
    }
    if (paused || open || seconds === undefined) return;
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
  }, [day.step, paused, open, setDay]);

  return (
    <main
      className={open ? "open" : undefined}
      onKeyDown={(e) => open && e.key === "Escape" && closeMenu()}
    >
      <SceneView view={viewOf(day)} act={actOf(day)} day={day} paused={paused || open} />
      <div className="corner">
        <header className="caption" aria-live="polite">
          {day.step === "dawn" && <p className="name">Cockpit</p>}
          <h1>{title}</h1>
          {/* sur téléphone, il se replie après lecture, à chaque étape */}
          <p key={day.step} className={day.step === "dawn" ? undefined : "thought"}>
            {text}
          </p>
        </header>
        <button
          type="button"
          className="menu-button"
          aria-expanded={open}
          ref={menu}
          onClick={() => setOpen(!open)}
        >
          {open ? "Fermer" : "Menu"}
        </button>
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: ce sont les liens qu'on active, au clavier aussi */}
        <nav className="pages" aria-label="En savoir plus" onClick={() => setOpen(false)}>
          <a href="#capteur">Son capteur</a>
          <a href="#equipe">Son équipe</a>
          <a href="#sources">Tiré du réel</a>
        </nav>
      </div>
      <section className="phone" aria-label="Outil de l'explorateur">
        <Screen day={day} onNext={next} />
      </section>
      <nav className={jumping ? "hours shown" : "hours"} aria-label="Moments de la journée">
        <button
          type="button"
          className="jump"
          aria-expanded={jumping}
          ref={jump}
          onClick={() => setJumping(!jumping)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7v5l3.5 2" />
          </svg>
          <span>Raccourcis</span>
        </button>
        {chapters.map((c) => (
          <button
            key={c.from}
            type="button"
            className="chapter"
            aria-pressed={c === chapter}
            onClick={() => {
              setDay(goTo(day, c.from));
              if (open) closeMenu();
              if (jumping) {
                setJumping(false);
                jump.current?.focus();
              }
            }}
          >
            {c.label}
          </button>
        ))}
      </nav>
      <button type="button" className="sound" onClick={sound.toggle}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path className="horn" d="M3 9.5v5h4l5.5 4.5v-14L7 9.5Z" />
          <path
            d={sound.on ? "M16 9a4.2 4.2 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" : "m16 9.5 5 5m0-5-5 5"}
          />
        </svg>
        <span>{sound.on ? "Couper" : "Activer"} le son</span>
      </button>
    </main>
  );
}
