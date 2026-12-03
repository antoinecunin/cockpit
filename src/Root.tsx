import { lazy, Suspense, useState, useSyncExternalStore } from "react";
import { App } from "./App";
import { type Day, firstDay } from "./day/day";

/** Les pages à côté de la journée, ouvertes par l'adresse : `#capteur`, `#sources`, `#equipe`. */
const pages = {
  capteur: lazy(() => import("./pages/sensor/SensorPage")),
  sources: lazy(() => import("./pages/sources/SourcesPage")),
  equipe: lazy(() => import("./pages/team/TeamPage")),
};

export interface PageProps {
  /** La journée en cours : elle attend pendant qu'on lit une page. */
  day: Day;
}

function watchHash(changed: () => void) {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
}

export function Root() {
  const [day, setDay] = useState<Day>(firstDay);
  const name = useSyncExternalStore(watchHash, () => location.hash.slice(1));
  if (!Object.hasOwn(pages, name)) return <App day={day} setDay={setDay} />;
  const Page = pages[name as keyof typeof pages];
  return (
    <Suspense>
      <div className="page">
        <nav aria-label="Retour">
          <a href="#journee">Retour à la journée</a>
        </nav>
        <Page day={day} />
      </div>
    </Suspense>
  );
}
