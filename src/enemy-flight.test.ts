import { expect, it } from "vitest";
import { raiderPosition, raiderDuration, strikerPosition, retreatY } from "./enemy-flight";
import { enemyWidths } from "./encounters";

// Half the drawn width: a ship this far past an edge is fully offscreen.
const raiderHalf = enemyWidths.raider / 2,
  strikerHalf = enemyWidths.striker / 2;

it("raider starts and ends fully offscreen in either orientation", () => {
  for (const mirror of [true, false]) {
    expect(raiderPosition(0, mirror).y).toBeLessThan(-raiderHalf);
    expect(raiderPosition(raiderDuration - 0.01, mirror).y).toBeLessThan(-raiderHalf);
  }
});
it("every striker clears the exit edge before its encounter ends", () => {
  for (const direction of [-1, 1])
    for (let lane = -3; lane <= 3; lane++) {
      const { x } = strikerPosition(5.99, lane, direction);
      expect(direction > 0 ? x - strikerHalf : -x - strikerHalf).toBeGreaterThan(direction > 0 ? 360 : 0);
    }
});
it("boss approach withdraws surviving airframes continuously and never moves already-clear ships back onscreen", () => {
  for (const y of [0, 95, 340, 480]) {
    expect(retreatY(y, 3, 40)).toBe(y);
    expect(retreatY(y, 1.5, 40)).toBeLessThan(y);
    expect(retreatY(y, 0, 40)).toBe(-48);
  }
  expect(retreatY(-100, 0, 40)).toBe(-100);
});
