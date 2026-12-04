import { describe, expect, it } from "vitest";
import {
  activities,
  advance,
  advice,
  alertHour,
  bodyPeak,
  clock,
  type Day,
  departure,
  goTo,
  leakLitres,
  leaveBefore,
  newDay,
  type Step,
  weather,
} from "../src/day/day";
import { epilogue, eve } from "../src/day/epilogue";
import { stopHour, tarpReady, trekBody } from "../src/day/tomorrow";
import { viewOf } from "../src/day/view";
import { seedIn, weatherOf } from "../src/day/weather";
import { BODY_ALERT, bodyTemperature } from "../src/mission/body";

/** Les étapes jouées jusqu'à la fin, à partir de `day`. */
function played(day: Day): Step[] {
  const all: Step[] = [day.step];
  let now = day;
  while (now.step !== "end") {
    now = advance(now);
    all.push(now.step);
  }
  return all;
}

const branches: Day[] = [];
for (const raid of ["leave", "postpone"] as const)
  for (const stayed of [true, false])
    for (const radio of ["panel", "rationed"] as const)
      for (const snake of ["watch", "chase"] as const)
        for (const yes of [true, false])
          for (let seed = 0; seed < 8; seed++)
            branches.push({
              step: "recap",
              raid,
              stayed,
              radio,
              snake,
              seed,
              push: yes,
              tarp: yes,
              measured: yes,
              tidied: yes,
              call: yes ? "now" : "evening",
            });

describe("journée", () => {
  it("va de l'aube à la nuit, puis au lendemain", () => {
    const all = played(newDay);
    expect(all.slice(0, 3)).toEqual(["dawn", "radio", "panels"]);
    expect(all.slice(all.indexOf("sleep"))).toEqual([
      "sleep",
      "recap",
      "sunrise",
      "signs",
      "storm",
      "voice",
      "calm",
      "end",
    ]);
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

  it("les quatre façons de jouer la chaleur donnent quatre maximums, et l'alerte de 15 h", () => {
    const days = [false, true].flatMap((stayed) =>
      (["now", "later"] as const).map((pump): Day => ({ ...newDay, stayed, pump })),
    );
    expect(new Set(days.map((day) => bodyPeak(day).toFixed(1))).size).toBe(4);
    for (const day of days) {
      expect(bodyTemperature(activities(day), 15)).toBeGreaterThanOrEqual(BODY_ALERT);
    }
  });

  it("conseille d'attendre si les réflexes sont restés lents", () => {
    expect(advice({ ...newDay, morningReflex: 300, eveningReflex: 400 })).toBe("postpone");
    expect(advice({ ...newDay, morningReflex: 300, eveningReflex: 310 })).toBe("leave");
  });

  it("écrit l'heure à la française", () => {
    expect([clock(6.35), clock(15), clock(7.05)]).toEqual(["6 h 20", "15 h", "7 h 05"]);
  });
});

describe("jour 38", () => {
  it("reste court dans toutes les branches, et finit toujours", () => {
    for (const day of branches) {
      const screens = played(day).length - 1;
      expect(screens).toBeGreaterThanOrEqual(3);
      expect(screens).toBeLessThanOrEqual(6);
    }
  });

  it("revenir au jour 37 efface ce qui a été décidé le lendemain", () => {
    const played = { ...newDay, radio: "panel", measured: true, tidied: true } as const;
    expect(goTo(played, "walk")).toEqual({ step: "walk", radio: "panel" });
    expect(goTo({ ...played, raid: "postpone" }, "reading").measured).toBe(true);
  });

  it("se joue sans avoir joué le jour 37", () => {
    expect(goTo(newDay, "sunrise").step).toBe("sunrise");
    expect(goTo({ ...newDay, raid: "postpone" }, "sunrise").step).toBe("measures");
  });

  it("monte l'abri avant le vent quand on le connaît", () => {
    for (let seed = 0; seed < 50; seed++) {
      for (const push of [true, false]) {
        const day: Day = { step: "stop", seed, stayed: true, raid: "leave", push };
        expect(stopHour(day)).toBeGreaterThan(7);
        expect(tarpReady(day)).toBeLessThan(weather(day).wind ?? 24);
      }
    }
    const day: Day = { step: "stop", stayed: true, raid: "leave" };
    expect(trekBody(day, tarpReady(day))).toBeLessThan(38);
    expect(trekBody({ ...day, push: true }, 11)).toBeGreaterThan(38);
  });

  it("montre la tempête là où il est", () => {
    const place = (day: Omit<Day, "step">) => viewOf({ ...day, step: "storm" }).place;
    expect(place({ raid: "leave", stayed: true })).toBe("shelter");
    expect(place({ raid: "leave", stayed: false, tarp: true })).toBe("shelter");
    expect(place({ raid: "leave", stayed: false, tarp: false })).toBe("storm");
    expect(place({ raid: "postpone" })).toBe("night");
  });

  it("couvre les panneaux de sable si personne ne les a protégés", () => {
    const dusty = (day: Omit<Day, "step">) => viewOf({ ...day, step: "end" }).dusty;
    expect(dusty({ raid: "postpone", stayed: true, tidied: false })).toBe(true);
    expect(dusty({ raid: "postpone", stayed: true, tidied: true })).toBe(false);
    expect(dusty({ raid: "postpone", measured: true })).toBe(false);
    expect(dusty({ raid: "postpone", stayed: true, tidied: false, seed: 1 })).toBe(false);
  });

  it("ne raconte pas la suite la veille", () => {
    const unknown: Day = { step: "recap", raid: "leave", stayed: false };
    expect(eve(unknown)).toBe(eve({ ...unknown, seed: 1 }));
    expect(epilogue(unknown)).not.toEqual(epilogue({ ...unknown, seed: 1 }));
  });
});

describe("hasard", () => {
  it("la première partie est toujours la même, la suivante change", () => {
    expect(weather(newDay)).toEqual({ wind: 12, lasts: 5 });
    const replay = advance({ ...newDay, step: "end" });
    expect(replay).toEqual({ step: "dawn", seed: 1 });
    expect(weather(replay).wind).toBeUndefined();
  });

  it("une graine donne toujours la même météo, et le camp est calme avant le soir", () => {
    const all = Array.from({ length: 200 }, (_, seed) => weatherOf(seed));
    expect(all).toEqual(Array.from({ length: 200 }, (_, seed) => weatherOf(seed)));
    expect(new Set(all.map((w) => w.wind)).size).toBe(6);
    for (const { wind = 0, lasts } of all) expect(wind + lasts).toBeLessThanOrEqual(19);
  });

  it("lit la graine dans l'adresse, et ignore le reste", () => {
    expect(["?graine=7", "?graine=-1", "?graine=abc", ""].map(seedIn)).toEqual([7, 0, 0, 0]);
  });
});
