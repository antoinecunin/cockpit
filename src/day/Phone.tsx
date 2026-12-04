import { type ReactNode, useEffect, useState } from "react";
import { Recap } from "../recap/Recap";
import { type Props, screens, tones } from "./Screen";

/** Un double-clic ne doit pas répondre à un écran qu'on n'a pas encore lu. */
const UNREAD_MS = 250;

/**
 * Un écran qui vient d'arriver. Il ignore d'abord les clics, et ne colore pas la réponse
 * qui apparaît sous une souris immobile : elle aurait l'air conseillée.
 */
function Fresh({ tone, children }: { tone: string; children: ReactNode }) {
  const [unread, setUnread] = useState(true);
  const [still, setStill] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setUnread(false), UNREAD_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div
      className={["screen", tone, unread && "unread", still && "still"].filter(Boolean).join(" ")}
      onPointerMove={(e) => {
        if (still && (e.movementX || e.movementY)) setStill(false);
      }}
    >
      {children}
    </div>
  );
}

/** L'écran de l'outil à l'étape en cours. */
export function Phone({ day, onNext }: Props) {
  const { step } = day;
  return (
    <Fresh key={step} tone={tones[step] ?? ""}>
      {step === "recap" || step === "end" ? (
        <Recap day={day} onNext={() => onNext()} />
      ) : (
        screens[step]({ day, onNext })
      )}
    </Fresh>
  );
}
