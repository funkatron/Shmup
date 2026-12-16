import { describe, expect, it } from "vitest";
import { raiderPosition } from "../../src/enemy-flight";
import { frigatePosition } from "../../src/frigate-flight";
import { frigateXY, raiderXY } from "./paths";

// The tool's defaults for each path, as set in tool.ts, with the speed multiplier at 1.
const raider = { speed: 1, pace: 1.5, sweep: 90, top: 65, dive: 210, duration: 7 };
const frigate = { speed: 1, pace: 70, sweep: 120, height: 95, duration: 12, transition: 1.2 };
const ages = Array.from({ length: 61 }, (_, i) => i * 0.2);

describe("enemy behavior tool paths at their defaults", () => {
  it("flies the raider along the game's path", () => {
    for (const age of ages.filter((a) => a <= 7)) {
      const game = raiderPosition(age, false);
      expect(raiderXY(raider, age).x).toBeCloseTo(game.x, 6);
      expect(raiderXY(raider, age).y).toBeCloseTo(game.y, 6);
    }
  });

  it("flies the frigate along the game's path", () => {
    for (const age of ages) {
      const game = frigatePosition(age, false);
      expect(frigateXY(frigate, age).x).toBeCloseTo(game.x, 6);
      expect(frigateXY(frigate, age).y).toBeCloseTo(game.y, 6);
    }
  });

  it("scales a path's clock with the speed multiplier", () => {
    const fast = raiderXY({ ...raider, speed: 2 }, 1.5);
    const game = raiderPosition(3, false);
    expect(fast.x).toBeCloseTo(game.x, 6);
    expect(fast.y).toBeCloseTo(game.y, 6);
  });
});
