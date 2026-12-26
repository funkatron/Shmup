import { describe, expect, it } from "vitest";
import { addPoints, newRun } from "./run-state";

const played = { demo: false, invulnerable: false };

describe("a run", () => {
  it("starts at 0 and counts towards the high score", () => {
    expect(newRun()).toMatchObject({ score: 0, scoreCounted: true });
    expect(newRun().stats.hitsByDistrict).toEqual({});
    expect(newRun()).toMatchObject({ lives: 3, nextExtend: 30000, surplusChips: 0 });
    expect(newRun().fighter.safeSeconds).toBe(0);
  });

  it("starts with its own counters and weapons, not the last run's", () => {
    const first = newRun();
    first.stats.hitsTaken++;
    first.stats.beams.hits++;
    first.stats.killsByClass.scout = 1;
    first.fighter.cannonLevel = 4;
    const second = newRun();
    expect(second.stats).toMatchObject({ hitsTaken: 0, beams: { hits: 0 }, killsByClass: {} });
    expect(second.fighter.cannonLevel).toBe(1);
  });

  it("adds up points, and takes them away", () => {
    const run = newRun();
    addPoints(run, 100, played);
    addPoints(run, 400, played);
    addPoints(run, -250, played);
    expect(run).toMatchObject({ score: 250, scoreCounted: true });
  });

  it.each([
    ["in the demo", { demo: true, invulnerable: false }],
    ["while invulnerable", { demo: false, invulnerable: true }],
  ])("stops counting for good once points are scored %s", (_, flight) => {
    const run = newRun();
    addPoints(run, 100, flight);
    expect(run).toMatchObject({ score: 100, scoreCounted: false });
    addPoints(run, 100, played);
    expect(run).toMatchObject({ score: 200, scoreCounted: false });
  });
});
