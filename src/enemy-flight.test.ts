import { expect, it } from "vitest";
import { retreatY } from "./enemy-flight";

it("boss approach withdraws surviving airframes continuously and never moves already-clear ships back onscreen", () => {
  for (const y of [0, 95, 340, 480]) {
    expect(retreatY(y, 3, 40)).toBe(y);
    expect(retreatY(y, 1.5, 40)).toBeLessThan(y);
    expect(retreatY(y, 0, 40)).toBe(-48);
  }
  expect(retreatY(-100, 0, 40)).toBe(-100);
});
