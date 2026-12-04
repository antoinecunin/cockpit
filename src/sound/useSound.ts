import { useEffect, useRef, useState } from "react";
import type { Day, Step } from "../day/day";
import { viewOf } from "../day/view";
import { signals } from "../gil/signals";
import { createSound, moodOf, type Sound } from "./createSound";

/** Les étapes où le téléphone prévient l'explorateur. */
const alerts: Step[] = ["beacon", "pump", "snake", "storm"];

/** Le son de la journée, coupé tant qu'on ne le demande pas. */
export function useSound(day: Day, paused: boolean) {
  const [on, setOn] = useState(false);
  const sound = useRef<Sound>(undefined);

  useEffect(() => {
    if (on) sound.current?.play(moodOf(day.step, viewOf(day), paused));
  }, [on, day, paused]);

  useEffect(() => {
    if (on && alerts.includes(day.step)) sound.current?.alert();
  }, [on, day.step]);

  useEffect(() => {
    if (!on) return;
    const caw = () => sound.current?.caw();
    signals.addEventListener("caw", caw);
    return () => signals.removeEventListener("caw", caw);
  }, [on]);

  useEffect(() => () => sound.current?.stop(), []);

  const toggle = () => {
    if (on) {
      sound.current?.stop();
      sound.current = undefined;
      setOn(false);
      return;
    }
    try {
      sound.current = createSound(); // pendant le clic, sinon le navigateur refuse
      setOn(true);
    } catch {
      // pas de son dans ce navigateur : la journée se joue sans
    }
  };
  return { on, toggle };
}
