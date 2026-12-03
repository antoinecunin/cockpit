import { describe, expect, it } from "vitest";
import {
  advance,
  advice,
  alertHour,
  bodyPeak,
  clock,
  type Day,
  departure,
  leakLitres,
  leaveBefore,
  newDay,
  steps,
  tomorrow,
} from "../src/day/day";

describe("journée", () => {
  it("va de l'aube au bilan, puis recommence à zéro", () => {
    let day: Day = { ...newDay, radio: "panel" };
    for (const _ of steps.slice(1)) day = advance(day);
    expect(day).toEqual({ step: "recap", radio: "panel" });
    expect(advance(day)).toEqual(newDay);
  });

  it("laisse toujours partir avant la chaleur", () => {
    expect(departure({ ...newDay, cleaner: "me" })).toBeLessThanOrEqual(leaveBefore);
  });

  it("alerte au milieu de la matinée, à la balise", () => {
    const hour = alertHour(newDay);
    expect(hour).toBeGreaterThan(9.5);
    expect(hour).toBeLessThan(11.5);
  });

  it("rester à la balise fait monter le corps et change le conseil du soir", () => {
    const stayed: Day = { ...newDay, stayed: true };
    expect(bodyPeak(stayed)).toBeGreaterThan(bodyPeak(newDay));
    expect(advice(newDay)).toBe("leave");
    expect(advice(stayed)).toBe("postpone");
  });

  it("réparer la fuite en plein soleil fait chauffer, attendre coûte de l'eau", () => {
    const now = bodyPeak({ ...newDay, pump: "now" });
    expect(now).toBeGreaterThanOrEqual(bodyPeak({ ...newDay, pump: "later" }));
    expect(leakLitres.later).toBeGreaterThan(leakLitres.now);
  });

  it("raconte un lendemain différent pour chaque pari", () => {
    const days: Day[] = [
      { ...newDay, raid: "leave", stayed: true },
      { ...newDay, raid: "leave", stayed: false, radio: "panel" },
      { ...newDay, raid: "leave", stayed: false, radio: "rationed" },
      { ...newDay, raid: "postpone", stayed: true },
      { ...newDay, raid: "postpone", stayed: false },
    ];
    expect(new Set(days.map(tomorrow)).size).toBe(days.length);
  });

  it("conseille d'attendre si les réflexes sont restés lents", () => {
    expect(advice({ ...newDay, morningReflex: 300, eveningReflex: 400 })).toBe("postpone");
    expect(advice({ ...newDay, morningReflex: 300, eveningReflex: 310 })).toBe("leave");
  });

  it("écrit l'heure à la française", () => {
    expect([clock(6.35), clock(15), clock(7.05)]).toEqual(["6 h 20", "15 h", "7 h 05"]);
  });
});
