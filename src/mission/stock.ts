/**
 * Inventaire de la mission : 121 jours seul, sans ravitaillement.
 * Le décor et l'outil lisent ces mêmes nombres : ce qui est affiché est visible au camp.
 */
export const DAY = 37;
export const DURATION = 121;
/** Jours restants, aujourd'hui compris. */
export const DAYS_LEFT = DURATION - DAY + 1;

const daysElapsed = DAY - 1;

const tanks = 2;
const litresPerTank = 1000;
const litresPerDay = 12;
export const water = {
  tanks,
  litresPerTank,
  litresPerDay,
  left: tanks * litresPerTank - daysElapsed * litresPerDay,
};

const crates = 6;
const daysPerCrate = 21;
const foodDaysLeft = crates * daysPerCrate - daysElapsed;
export const food = {
  daysPerCrate,
  daysLeft: foodDaysLeft,
  cratesLeft: Math.ceil(foodDaysLeft / daysPerCrate),
};

const raidDays = 4;
const raidLitres = raidDays * 10;
/** Le raid qui part demain : 10 L par jour, en jerricans de 20 L. */
export const raid = { days: raidDays, litres: raidLitres, jerrycans: raidLitres / 20 };

export const solar = { panels: 4, watts: 400 };
