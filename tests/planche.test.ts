import { describe, expect, it } from "vitest";
import { type Day, newDay } from "../src/day/day";
import { boardOf, inWords, whatIf } from "../src/recap/board";
import { qrCode } from "../src/recap/qr";

const careful: Day = {
  ...newDay,
  step: "recap",
  radio: "panel",
  cleaner: "guard",
  stayed: false,
  pump: "later",
  raid: "leave",
  snake: "watch",
};
const bold: Day = {
  ...careful,
  radio: "rationed",
  cleaner: "me",
  stayed: true,
  pump: "now",
  raid: "postpone",
  snake: "chase",
};

describe("planche", () => {
  it("change d'image à chaque choix", () => {
    const images = (day: Day) => boardOf(day).cases.map((c) => c.image);
    expect(images(careful)).toHaveLength(6);
    // seule la case de 15 h est commune
    expect(images(careful).filter((i) => images(bold).includes(i))).toEqual(["epuise"]);
    expect(boardOf(careful).title).not.toBe(boardOf(bold).title);
  });

  it("garde quatre cases quand tout a été sauté", () => {
    expect(boardOf({ step: "recap" }).cases).toHaveLength(4);
  });

  it("ajoute le lendemain quand il a été joué", () => {
    const end = (day: Partial<Day>) => boardOf({ ...careful, step: "end", ...day });
    expect(
      end({})
        .cases.slice(6)
        .map((c) => c.image),
    ).toEqual(["horizon", "tempete"]);
    expect(end({ tarp: true }).cases.at(-1)?.image).toBe("abri");
    expect(end({ seed: 1 }).cases.at(-1)?.image).toBe("voyage-soir");
    expect(
      end({ raid: "postpone", measured: true })
        .cases.slice(6)
        .map((c) => c.image),
    ).toEqual(["station-finir", "camp-tempete"]);
  });

  it("montre les vrais temps, et seulement s'ils existent", () => {
    const words = inWords(
      boardOf({
        ...careful,
        morningReflex: 312,
        eveningReflex: 345,
        normalScreen: 6240,
        simpleScreen: 900,
      }),
    );
    for (const value of ["312", "345", "6,2", "0,9"]) expect(words).toContain(value);
    expect(inWords(boardOf(careful))).not.toContain("réagir");
  });

  it("dit ce qu'un autre choix aurait changé, dans le bon sens", () => {
    expect(whatIf(bold)).toMatch(/80\sL d'eau en moins/);
    expect(whatIf(careful)).not.toBe(whatIf(bold));
    expect(whatIf(careful)).toContain("vous auriez su quand monter l'abri");
    expect(whatIf({ ...careful, seed: 1 })).toContain("vous auriez su que rien ne viendrait");
    expect(whatIf({ step: "recap" })).toContain("sauté");
  });
});

describe("QR code", () => {
  it("prend la taille qu'il faut", () => {
    expect(qrCode("https://a.fr")).toHaveLength(21);
    expect(qrCode("https://cockpit.example.fr")).toHaveLength(25);
    expect(qrCode("x".repeat(106))).toHaveLength(41);
    expect(qrCode("x".repeat(107))).toBeUndefined();
  });
});
