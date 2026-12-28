import { describe, expect, it } from "vitest";
import { addPoints, newRun, winLives } from "./run-state";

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

  it("wins a life on reaching 30,000, once", () => {
    const run = newRun();
    addPoints(run, 29950, played);
    expect(winLives(run, played)).toBe(0);
    addPoints(run, 100, played);
    expect(winLives(run, played)).toBe(1);
    expect(winLives(run, played)).toBe(0);
    expect(run.lives).toBe(4);
  });

  it("holds five lives at most", () => {
    const run = newRun();
    addPoints(run, 500000, played);
    winLives(run, played);
    expect(run.lives).toBe(5);
  });

  it("wins lives on a continued run, but none in the demo or while invulnerable", () => {
    const run = { ...newRun(), scoreCounted: false, score: 30000 };
    expect(winLives(run, { demo: true, invulnerable: false })).toBe(0);
    expect(winLives(run, { demo: false, invulnerable: true })).toBe(0);
    expect(winLives(run, played)).toBe(1);
  });
});
