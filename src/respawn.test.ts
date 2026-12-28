import { describe, expect, it } from "vitest";
import { respawnRules, respawnView, stepRespawn } from "./respawn";

const { goneSeconds, riseSeconds, startY, restY } = respawnRules;

describe("the new fighter after a lost life", () => {
  it("is gone at first, then starts below the playfield", () => {
    expect(respawnView({ age: 0 })).toEqual({ phase: "gone" });
    expect(respawnView({ age: goneSeconds - 0.01 })).toEqual({ phase: "gone" });
    expect(respawnView({ age: goneSeconds })).toEqual({ phase: "rising", y: startY });
  });

  it("only climbs, and never past its place", () => {
    let previous = startY + 1;
    for (let age = goneSeconds; age < goneSeconds + riseSeconds; age += 1 / 60) {
      const view = respawnView({ age });
      if (view.phase !== "rising") throw new Error(`${view.phase} at ${age}`);
      expect(view.y).toBeLessThan(previous);
      expect(view.y).toBeGreaterThanOrEqual(restY);
      previous = view.y;
    }
    expect(previous).toBeCloseTo(restY, 0);
  });

  it("arrives once its flight is over", () => {
    expect(respawnView({ age: goneSeconds + riseSeconds + 0.001 })).toEqual({ phase: "arrived" });
  });

  it("is in the same place after many small steps as after one long one", () => {
    const small = { age: 0 };
    for (let step = 0; step < 54; step++) stepRespawn(small, 1 / 60);
    const long = { age: 0 };
    stepRespawn(long, 0.9);
    const [a, b] = [respawnView(small), respawnView(long)];
    if (a.phase !== "rising" || b.phase !== "rising") throw new Error("not rising");
    expect(a.y).toBeCloseTo(b.y, 6);
  });
});
