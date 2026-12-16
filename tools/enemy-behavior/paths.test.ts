import { describe, expect, it } from "vitest";
import { frigatePosition } from "../../src/frigate-flight";
import { frigateXY } from "./paths";

// The tool's defaults for each path, as set in tool.ts, with the speed multiplier at 1.
// The raider, stalkers and strikers fly the game's own path functions in the tool, so they need no check here.
const frigate = { speed: 1, pace: 70, sweep: 120, height: 95, duration: 12, transition: 1.2 };
const ages = Array.from({ length: 61 }, (_, i) => i * 0.2);

describe("enemy behavior tool paths at their defaults", () => {
  it("flies the frigate along the game's path", () => {
    for (const age of ages) {
      const game = frigatePosition(age, false);
      expect(frigateXY(frigate, age).x).toBeCloseTo(game.x, 6);
      expect(frigateXY(frigate, age).y).toBeCloseTo(game.y, 6);
    }
  });

  it("scales a path's clock with the speed multiplier", () => {
    const fast = frigateXY({ ...frigate, speed: 2 }, 1.5);
    const game = frigatePosition(3, false);
    expect(fast.x).toBeCloseTo(game.x, 6);
    expect(fast.y).toBeCloseTo(game.y, 6);
  });
});
