import { describe, expect, it } from "vitest";
import { activities, alertHour, type Day, newDay } from "../src/day/day";
import { BODY_ALERT, BODY_REST, bodyTemperature } from "../src/mission/body";
import {
  bodyStep,
  doing,
  reading,
  run,
  type Sensor,
  start,
  surge,
  toggleNetwork,
  toggleOrder,
} from "../src/pages/sensor/simulation";

const day: Day = { ...newDay, cleaner: "guard", pump: "now", stayed: false };
const today = activities(day);

/** Toutes les minutes d'une journée, de minuit à minuit. */
function minutes(): Sensor[] {
  const all = [start(today, 0)];
  for (let i = 1; i < 1440; i++) all.push(run(all.at(-1) as Sensor, today, 1));
  return all;
}

describe("capteur", () => {
  it("calcule le corps comme la journée", () => {
    const from = today[0]?.from ?? 0;
    let body = BODY_REST;
    for (let h = from; h < 16; h += 1 / 60) {
      const now = today.find((a) => h >= a.from && h < a.to);
      if (now) body = bodyStep(body, h, now, 1 / 60);
    }
    expect(body).toBeCloseTo(bodyTemperature(today, 16), 1);
  });

  it("vibre au même moment que dans la journée, sans clignoter", () => {
    const all = minutes();
    const raised = all.filter((s, i) => s.alert && !all[i - 1]?.alert).map((s) => s.hour);
    expect(raised).toHaveLength(2);
    expect(Math.abs((raised[0] ?? 0) - alertHour(day))).toBeLessThan(0.4);
  });

  it("varie progressivement, la nuit plus calme que la marche", () => {
    const all = minutes().map(reading);
    const jumps = all.slice(1).map((r, i) => Math.abs(r.body - (all[i]?.body ?? r.body)));
    expect(Math.max(...jumps)).toBeLessThan(0.1);
    const hearts = all.map((r) => r.heart);
    expect(Math.min(...hearts)).toBeGreaterThan(45);
    expect(Math.max(...hearts)).toBeLessThan(160);
    expect(hearts[7.5 * 60]).toBeGreaterThan((hearts[3 * 60] ?? 0) + 40);
  });

  it("réagit tout de suite à un dépassement forcé, puis se calme", () => {
    for (const hour of [3, 9, 11.5, 15.5, 23.9]) {
      const hot = surge(start(today, hour));
      expect(hot.alert).toBe(true);
      expect(reading(hot).body).toBeGreaterThan(BODY_ALERT);
      const later = run(hot, today, 40);
      expect(later.alert).toBe(false);
      expect(later.body).toBeGreaterThan(36.6);
    }
  });

  it("marcher en plein après-midi déclenche l'alerte, l'ombre la calme", () => {
    const walking = run(toggleOrder(start(today, 16), "walk"), today, 80);
    expect(walking.alert).toBe(true);
    expect(run(toggleOrder(walking, "shade"), today, 60).alert).toBe(false);
  });

  it("garde le message tant que le réseau est coupé", () => {
    const waiting = surge(toggleNetwork(start(today, 9)));
    expect(waiting.messages[0]?.sentAt).toBeUndefined();
    const sent = toggleNetwork(run(waiting, today, 5));
    expect(sent.messages[0]?.sentAt).toBeCloseTo(9 + 5 / 60, 5);
  });

  it("recommence la journée à minuit", () => {
    const next = run(surge(start(today, 23.9)), today, 30);
    expect(next.hour).toBeCloseTo(0.4, 5);
    expect(next.history.every((p) => p.hour <= next.hour)).toBe(true);
  });
});

it("le capteur raconte la fuite comme elle a été jouée", () => {
  const at = (hour: number, pump: "now" | "later") =>
    doing({ hour }, activities({ step: "dawn", pump })).label;
  expect(at(13.2, "now")).toBe("Il répare une fuite au soleil");
  expect(at(13.2, "later")).toBe("Il se repose à l'ombre");
  expect(at(14.8, "now")).toBe("Il se repose à l'ombre");
  expect(at(14.8, "later")).toBe("Il vide le seau sous la fuite");
});
