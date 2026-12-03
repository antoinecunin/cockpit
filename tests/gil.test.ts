import { describe, expect, test } from "vitest";
import { type Day, steps } from "../src/day/day";
import { createPicker, helpFor, remarksFor, storiesFor } from "../src/gil/lines";
import { maySpeak, parsePrefs } from "../src/gil/prefs";

const kinds = ["help", "remark", "story"] as const;

describe("ce que dit Gil", () => {
  test("une phrase ne revient pas tant que les autres ne sont pas passées", () => {
    const pick = createPicker();
    const lines = [{ text: "a" }, { text: "b" }, { text: "c" }];
    expect([1, 2, 3, 4].map(() => pick(lines)?.text)).toEqual(["a", "b", "c", "a"]);
    expect(pick([])).toBeUndefined();
  });

  test("il commente d'abord les choix du visiteur", () => {
    const first = (day: Day) => remarksFor(day)[0]?.text;
    expect(first({ step: "panels", radio: "panel" })).toContain("Un kilo de plus");
    expect(first({ step: "panels", radio: "rationed" })).toContain("Deux heures de radio");
    expect(first({ step: "evening", pump: "later" })).toContain("90 litres");
    expect(first({ step: "sleep", snake: "chase" })).toContain("Sous les caisses");
    expect(storiesFor({ step: "evening", cleaner: "me" })[0]?.text).toContain("nettoyé");
  });

  test("il aide et il répond à chaque étape", () => {
    for (const step of steps) {
      expect(helpFor({ step }).length, step).toBeGreaterThan(30);
      expect(storiesFor({ step }).length, step).toBeGreaterThan(1);
    }
    expect(helpFor({ step: "evening", morningReflex: 300 })).toContain("360");
  });
});

describe("quand Gil a le droit de parler", () => {
  test("plus il est discret, moins il parle de lui-même", () => {
    const said = (level: number) =>
      kinds.filter((k) => maySpeak(k, "radio", { level, silent: false }));
    expect(said(0)).toEqual(["help"]);
    expect(said(1)).toEqual(["help", "remark"]);
    expect(said(2)).toEqual(["help", "remark", "story"]);
  });

  test("jamais quand l'explorateur est épuisé, ni quand on l'a fait taire", () => {
    for (const kind of kinds) {
      for (const step of ["blurred", "shade", "wet", "drink"] as const)
        expect(maySpeak(kind, step, { level: 2, silent: false })).toBe(false);
      expect(maySpeak(kind, "radio", { level: 2, silent: true })).toBe(false);
    }
  });

  test("des réglages absents ou abîmés ne cassent rien", () => {
    const byDefault = { level: 1, silent: false };
    for (const raw of [null, "", "{", "null", "3", '{"level":9}', '{"level":"length"}'])
      expect(parsePrefs(raw)).toEqual(byDefault);
    expect(parsePrefs('{"level":0,"silent":true}')).toEqual({ level: 0, silent: true });
  });
});
