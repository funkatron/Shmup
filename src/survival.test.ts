import { describe, expect, it } from "vitest";
import { newRun } from "./run-state";
import { extendsWon, isSafe, stepSafety, surplusBonus, survivalRules, takeHit, type HitFlags } from "./survival";

const played: HitFlags = { invulnerable: false, demo: false, scripted: false, lost: false };

function armedRun(cannon = 4, missiles = 4) {
  const run = newRun();
  run.fighter.cannonLevel = cannon;
  run.fighter.missileLevel = missiles;
  return run;
}

describe("a hit on the fighter", () => {
  it("takes a life and a level from each weapon, and starts the safe time", () => {
    const run = armedRun();
    const wing = { reserves: 0 };
    expect(takeHit(run, wing, played)).toEqual({ kind: "life", last: false });
    expect(run.lives).toBe(2);
    expect(run.fighter).toMatchObject({ cannonLevel: 3, missileLevel: 3, safeSeconds: 2.5 });
  });

  it("never takes the cannon below level 1 or the missiles below 0", () => {
    const run = armedRun(1, 0);
    takeHit(run, { reserves: 0 }, played);
    expect(run.fighter).toMatchObject({ cannonLevel: 1, missileLevel: 0 });
  });

  it("does nothing while the fighter is safe", () => {
    const run = armedRun();
    const wing = { reserves: 2 };
    takeHit(run, { reserves: 0 }, played);
    const before = structuredClone(run);
    expect(takeHit(run, wing, played)).toEqual({ kind: "none" });
    expect(run).toEqual(before);
    expect(wing.reserves).toBe(2);
  });

  it("counts the safe time down to 0 and no further", () => {
    const run = armedRun();
    takeHit(run, { reserves: 0 }, played);
    stepSafety(run.fighter, 1);
    expect(run.fighter.safeSeconds).toBe(1.5);
    expect(isSafe(run.fighter)).toBe(true);
    stepSafety(run.fighter, 2);
    expect(run.fighter.safeSeconds).toBe(0);
    expect(isSafe(run.fighter)).toBe(false);
    expect(takeHit(run, { reserves: 0 }, played).kind).toBe("life");
  });

  it("spends a banked reserve in place of a life, keeps the weapons, and gives 1 s of safety", () => {
    const run = armedRun();
    const wing = { reserves: 2 };
    expect(takeHit(run, wing, played)).toEqual({ kind: "shield" });
    expect(wing.reserves).toBe(1);
    expect(run.lives).toBe(3);
    expect(run.fighter).toMatchObject({ cannonLevel: 4, missileLevel: 4, safeSeconds: 1 });
  });

  it.each(["invulnerable", "demo", "scripted"] as const)("costs nothing when %s", (flag) => {
    const run = armedRun();
    const wing = { reserves: 1 };
    const before = structuredClone(run);
    expect(takeHit(run, wing, { ...played, [flag]: true })).toEqual({ kind: "free" });
    expect(run).toEqual(before);
    expect(wing.reserves).toBe(1);
  });

  it("is ignored once the run is lost", () => {
    const run = armedRun();
    expect(takeHit(run, { reserves: 1 }, { ...played, lost: true, invulnerable: true })).toEqual({ kind: "none" });
  });

  it("reports the last life", () => {
    const run = armedRun();
    const wing = { reserves: 0 };
    const results = [0, 1, 2].map(() => {
      run.fighter.safeSeconds = 0;
      return takeHit(run, wing, played);
    });
    expect(results).toEqual([
      { kind: "life", last: false },
      { kind: "life", last: false },
      { kind: "life", last: true },
    ]);
    expect(run.lives).toBe(0);
  });
});

describe("the bonus for a chip past the reserve cap", () => {
  it("rises from 500 by 500 and stops at 5,000", () => {
    const run = newRun();
    const paid = Array.from({ length: 12 }, () => surplusBonus(run));
    expect(paid).toEqual([500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5000, 5000]);
  });

  it("starts again at 500 after a life is lost", () => {
    const run = newRun();
    surplusBonus(run);
    surplusBonus(run);
    takeHit(run, { reserves: 0 }, played);
    expect(surplusBonus(run)).toBe(500);
  });
});

describe("extra lives", () => {
  it("wins none short of 30,000", () => {
    const run = newRun();
    run.score = 29999;
    expect(extendsWon(run)).toBe(0);
    expect(run.nextExtend).toBe(30000);
  });

  it("wins one at 30,000, once, and the next at 80,000", () => {
    const run = newRun();
    run.score = 30000;
    expect(extendsWon(run)).toBe(1);
    expect(run.nextExtend).toBe(80000);
    expect(extendsWon(run)).toBe(0);
  });

  it("wins every one a jump in score passes, but never past five lives", () => {
    const run = newRun();
    run.score = 130000;
    expect(extendsWon(run)).toBe(2);
    expect(run.nextExtend).toBe(180000);
    const short = newRun();
    short.lives = 1;
    short.score = 130000;
    expect(extendsWon(short)).toBe(3);
    const full = newRun();
    full.lives = survivalRules.maxLives;
    full.score = 30000;
    expect(extendsWon(full)).toBe(0);
    expect(full.nextExtend).toBe(80000);
  });
});
