import { useState } from "react";
import { moments } from "./moments";
import { SceneView } from "./SceneView";

export function App() {
  const [index, setIndex] = useState(0);
  const moment = moments[index] ?? moments[0];

  return (
    <main>
      <SceneView hour={moment.hour} moment={index} />
      <header className="caption" aria-live="polite">
        <h1>{moment.title}</h1>
        <p>{moment.story}</p>
      </header>
      <section className="phone" aria-label="Outil de l'explorateur">
        <div className={`screen ${moment.tone ?? ""}`}>
          {moment.screen}
          <button type="button" onClick={() => setIndex((index + 1) % moments.length)}>
            {moment.action}
          </button>
        </div>
      </section>
      <nav className="hours" aria-label="Moments de la journée">
        {moments.map((m, i) => (
          <button
            key={m.label}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {m.label}
          </button>
        ))}
      </nav>
    </main>
  );
}
