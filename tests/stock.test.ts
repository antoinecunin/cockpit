import { describe, expect, it } from "vitest";
import { DAYS_LEFT, food, raid, water } from "../src/mission/stock";

describe("Inventaire de la mission", () => {
  it("a assez d'eau et de vivres pour finir la mission", () => {
    expect(water.left).toBe(1568);
    expect(water.left).toBeGreaterThan(DAYS_LEFT * water.litresPerDay);
    expect(food.daysLeft).toBeGreaterThanOrEqual(DAYS_LEFT);
  });

  it("montre au camp ce que les nombres annoncent", () => {
    expect(food.cratesLeft).toBe(5);
    expect(raid.jerrycans).toBe(2);
  });
});
