import { describe, expect, it } from "vitest";
import { hitOutcome } from "./fighter-state";

describe("hitOutcome", () => {
  it.each(["shot", "blade", "beam"] as const)("takes no score for a %s and does not count it as terrain", (source) => {
    expect(hitOutcome(source, 10000, false)).toEqual({ terrain: false, scoreCost: 0 });
  });

  it("takes 250 points for terrain, and never more than the score", () => {
    expect(hitOutcome("terrain", 10000, false)).toEqual({ terrain: true, scoreCost: 250 });
    expect(hitOutcome("terrain", 100, false).scoreCost).toBe(100);
    expect(hitOutcome("terrain", 0, false).scoreCost).toBe(0);
  });

  it("still counts a terrain hit while invulnerable, at no cost", () => {
    expect(hitOutcome("terrain", 10000, true)).toEqual({ terrain: true, scoreCost: 0 });
  });
});
