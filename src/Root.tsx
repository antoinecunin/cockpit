import {
  type ComponentType,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { App } from "./App";
import type { Day } from "./day/day";
import { saveDay, savedDay } from "./day/saved";

export interface PageProps {
  /** La journée en cours : elle attend pendant qu'on lit une page. */
  day: Day;
}

/** Les pages à côté de la journée, ouvertes par l'adresse : `#capteur`, `#sources`, `#equipe`. */
const files = {
  capteur: () => import("./pages/sensor/SensorPage"),
  sources: () => import("./pages/sources/SourcesPage"),
  equipe: () => import("./pages/team/TeamPage"),
};
type PageName = keyof typeof files;

const isPage = (name: string): name is PageName => Object.hasOwn(files, name);

/** Réseau coupé : la journée, elle, continue. */
const Missing = () => (
  <main className="missing">
    <h1>Page introuvable</h1>
    <p>Elle n'a pas pu être téléchargée. Vérifiez votre connexion, puis rechargez le site.</p>
  </main>
);
const open = (name: PageName) =>
  lazy<ComponentType<PageProps>>(() => files[name]().catch(() => ({ default: Missing })));
const pages = { capteur: open("capteur"), sources: open("sources"), equipe: open("equipe") };

/** Le visiteur vise un lien : la page sera prête quand il cliquera. */
function prepare({ target }: Event) {
  const link = target instanceof Element && target.closest("a[href^='#']");
  const name = link ? (link.getAttribute("href") ?? "").slice(1) : "";
  if (isPage(name)) files[name]().catch(() => {}); // le clic réessaiera
}
for (const type of ["pointerover", "pointerdown", "focusin"]) addEventListener(type, prepare);

function watchHash(changed: () => void) {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
}

interface SheetProps extends PageProps {
  name: PageName;
  state: string;
  onSettled: () => void;
}

/** Une page, posée sur la journée comme une feuille. */
function Sheet({ name, day, state, onSettled }: SheetProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const Page = pages[name];
  // biome-ignore lint/correctness/useExhaustiveDependencies: une autre page arrive dans la même feuille
  useEffect(() => {
    sheet.current?.scrollTo(0, 0);
    const title = sheet.current?.querySelector("h1");
    title?.setAttribute("tabindex", "-1");
    title?.focus({ preventScroll: true });
  }, [name]);
  return (
    <div
      className={`page ${state}`}
      ref={sheet}
      inert={state === "leaving"}
      aria-hidden={state === "leaving"}
      onAnimationEnd={(e) => e.target === e.currentTarget && onSettled()}
    >
      <nav aria-label="Retour">
        <a href="#journee">Retour à la journée</a>
      </nav>
      <Page day={day} />
    </div>
  );
}

export function Root() {
  const [day, setDay] = useState<Day>(savedDay);
  useEffect(() => saveDay(day), [day]);
  const hash = useSyncExternalStore(watchHash, () => location.hash.slice(1));
  const asked = isPage(hash) ? hash : undefined;
  /** La page à l'écran : elle y reste le temps de repartir. */
  const [shown, setShown] = useState(asked);
  /** La page cache toute la journée. */
  const [covered, setCovered] = useState(asked !== undefined);
  /** Ouvert directement sur une page, le site ne charge la journée qu'au retour. */
  const [started, setStarted] = useState(!asked);
  if (asked && asked !== shown) setShown(asked);
  if (!asked && covered) setCovered(false);
  if (!asked && !started) setStarted(true);

  const behind = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!asked) return;
    return () => {
      // au même endroit qu'en partant : le lien, ou le menu où il est rangé
      const link = behind.current?.querySelector<HTMLElement>(`a[href="#${asked}"]`);
      const menu = behind.current?.querySelector<HTMLElement>(".menu-button");
      (link?.offsetParent ? link : menu)?.focus();
    };
  }, [asked]);

  return (
    <>
      {started && (
        <div
          className={covered ? "day covered" : "day"}
          ref={behind}
          inert={asked !== undefined}
          // certains lecteurs d'écran ignorent encore inert
          aria-hidden={asked !== undefined}
        >
          <App day={day} setDay={setDay} paused={shown !== undefined} />
        </div>
      )}
      {shown && (
        <Suspense>
          <Sheet
            name={shown}
            day={day}
            state={!asked ? "leaving" : covered ? "covering" : "arriving"}
            onSettled={() => (asked ? setCovered(true) : setShown(undefined))}
          />
        </Suspense>
      )}
    </>
  );
}
