import { describe, expect, it } from "vitest";
import { type Activity, BODY_ALERT, bodyTemperature } from "../src/mission/body";
import { airTemperature, lastSafeHour, wbgt, wbgtLimit, wetBulb } from "../src/mission/climate";

describe("climat", () => {
  it("atteint 47 °C à 15 h, la valeur donnée par le sujet", () => {
    expect(airTemperature(15)).toBeCloseTo(47, 1);
    expect(airTemperature(7)).toBeLessThan(30);
  });

  it("retrouve l'exemple publié par Stull : 20 °C et 50 % donnent 13,7 °C", () => {
    expect(wetBulb(20, 50)).toBeCloseTo(13.7, 1);
  });

  it("est plus supportable à l'ombre qu'au soleil", () => {
    expect(wbgt(12, true)).toBeLessThan(wbgt(12));
  });

  it("interdit la marche chargée en milieu de matinée", () => {
    const last = lastSafeHour();
    expect(last).toBeGreaterThan(7.5);
    expect(last).toBeLessThan(9.5);
    expect(wbgt(last)).toBeLessThanOrEqual(wbgtLimit(450));
  });
});

describe("corps", () => {
  const morning = (end: number): Activity[] => [
    { from: 6.3, to: 7, watts: 140, shade: false },
    { from: 7, to: 7.6, watts: 450, shade: false },
    { from: 7.6, to: end, watts: 230, shade: false },
    { from: end, to: end + 0.6, watts: 380, shade: false },
  ];

  it("chauffe davantage quand on reste une demi-heure de plus", () => {
    const back = bodyTemperature(morning(10.5), 11.1);
    const stayed = bodyTemperature(morning(11), 11.6);
    expect(back).toBeGreaterThan(BODY_ALERT);
    expect(stayed).toBeGreaterThan(back);
    expect(stayed).toBeLessThan(39);
  });

  it("redescend à l'ombre, peau mouillée", () => {
    const rest: Activity = { from: 11.1, to: 13, watts: 105, shade: true, cooling: true };
    const day = [...morning(10.5), rest];
    expect(bodyTemperature(day, 13)).toBeLessThan(bodyTemperature(day, 11.1) - 0.5);
  });
});
