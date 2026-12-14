import { describe, expect, it } from "vitest";
import { raiderPosition, strikerPosition } from "../../src/enemy-flight";
import { frigatePosition } from "../../src/frigate-flight";
import { frigateXY, raiderXY, stalkerXY, strikerXY } from "./paths";

// The tool's defaults for each path, as set in tool.ts, with the speed multiplier at 1.
const raider = { speed: 1, pace: 1.5, sweep: 90, top: 65, dive: 210, duration: 7 };
const frigate = { speed: 1, pace: 70, sweep: 120, height: 95, duration: 12, transition: 1.2 };
const striker = {
  speed: 1,
  pace: 1.7,
  lane: 40,
  vee: 22,
  height: 95,
  weave: 45,
  weaveRate: 2.5,
  descent: 30,
  duration: 6,
};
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

  it("flies every striker lane along the game's path, exiting to the right", () => {
    for (const lane of [-3, -1, 0, 2, 3]) {
      for (const age of ages.filter((a) => a <= 6)) {
        const game = strikerPosition(age, lane, 1);
        const tool = strikerXY(striker, age, lane);
        expect(tool.x).toBeCloseTo(game.x, 6);
        expect(tool.y).toBeCloseTo(game.y, 6);
        expect(tool.entry).toBeCloseTo(game.entry, 6);
        expect(tool.exit).toBeCloseTo(game.exit, 6);
      }
    }
  });

  it("scales a path's clock with the speed multiplier", () => {
    const fast = raiderXY({ ...raider, speed: 2 }, 1.5);
    const game = raiderPosition(3, false);
    expect(fast.x).toBeCloseTo(game.x, 6);
    expect(fast.y).toBeCloseTo(game.y, 6);
  });

  it("starts the stalkers on the game's first-wave sides and mirrors the next wave", () => {
    const stalker = { speed: 1, duration: 8, approach: 1.5, spread: 85, weave: 25, stack: 25 };
    // In the game the first wave is wave 1, so stalker 0 flies on the right: (0 + 1) % 2 is odd.
    expect(stalkerXY(stalker, 3, 0).side).toBe(1);
    expect(stalkerXY(stalker, 3, 1).side).toBe(-1);
    expect(stalkerXY(stalker, 3, 0, 2).side).toBe(-1);
    // Only the offset from the centre flips; the weave is shared. Risen stalkers sit 15 + spread away.
    expect(stalkerXY(stalker, 3, 0).x - stalkerXY(stalker, 3, 0, 2).x).toBeCloseTo(2 * (15 + stalker.spread), 6);
  });
});
