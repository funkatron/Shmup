import { describe, expect, it } from "vitest";
import { enemyWidths } from "./encounters";
import { sliderDefaults } from "./slider-param";
import {
  strikerFirstCooldown,
  strikerLane,
  strikerParams,
  strikerPosition,
  strikerRules,
  strikerRulesFrom,
  strikerWaveSeconds,
} from "./striker";
import { tuningLimits } from "./tuning";

// The striker path exactly as src/enemy-flight.ts wrote it before it moved here (build c7ea940),
// kept as the reference the shared module must match.
function previousGamePosition(age: number, lane: number, direction: number) {
  const progress = age * 1.7;
  const entry = Math.min(1, progress / 1.1);
  const p = Math.max(0, progress - 1.1);
  const exit = Math.max(0, Math.min(1, (age - 5.3) / 0.7));
  const x = 180 + lane * 40 + 45 * Math.sin(p * 2.5 + lane * 0.8);
  const outside = direction > 0 ? 390 : -30;
  return { x: x + (outside - x) * exit, y: 95 - Math.abs(lane) * 22 - 190 * (1 - entry) + p * 30, entry, exit };
}

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = {
  ...strikerRules,
  count: 7,
  vee: 22,
  height: 95,
  descent: 30,
  pace: 1.7,
  weave: 45,
  lane: 40,
  firstShot: 1.2,
  interval: 4,
  shotSpeed: 240,
};

describe("strikers", () => {
  it("fly the game's previous path at every moment, lane and side", () => {
    for (const direction of [1, -1])
      for (let lane = -3; lane <= 3; lane++)
        for (let age = 0; age <= 6; age += 0.02) {
          const now = strikerPosition(age, lane, direction, previousRules);
          const before = previousGamePosition(age, lane, direction);
          expect(now.x).toBeCloseTo(before.x, 9);
          expect(now.y).toBeCloseTo(before.y, 9);
          expect(now.entry).toBeCloseTo(before.entry, 9);
          expect(now.exit).toBeCloseTo(before.exit, 9);
        }
  });

  it("use the numbers from Edward's Tune runs of 2026-12-18 and 2026-12-29", () => {
    expect(strikerRules).toMatchObject({ hp: 2, count: 9, interval: 2, shotSpeed: 140, firstShot: 2, lane: 42 });
    expect(strikerRules).toMatchObject({ vee: 36, height: 125, descent: 60, pace: 1.4, weave: 30 });
  });

  it("place lanes and first cooldowns as the game did", () => {
    // The game used lanes i - 3 and first cooldowns 1.2 + i × 0.16.
    expect([0, 3, 6].map((i) => strikerLane(i, previousRules))).toEqual([-3, 0, 3]);
    expect(strikerFirstCooldown(6, previousRules)).toBeCloseTo(1.2 + 6 * 0.16, 9);
  });

  it("clear the exit edge before the squadron's time is up", () => {
    const half = enemyWidths.striker / 2;
    const outerLane = (strikerRules.count - 1) / 2;
    for (let lane = -outerLane; lane <= outerLane; lane++) {
      expect(strikerPosition(5.99, lane, 1).x - half).toBeGreaterThan(360);
      expect(strikerPosition(5.99, lane, -1).x + half).toBeLessThan(0);
    }
  });

  it("keep the game's 12-second squadrons with the shipped values at every tunable speed", () => {
    for (const speed of [tuningLimits.speed.min, 1, tuningLimits.speed.max]) expect(strikerWaveSeconds(speed)).toBe(12);
  });

  it("hold the next squadron until a long tuned one has left", () => {
    expect(strikerWaveSeconds(0.75, { ...strikerRules, duration: 14 })).toBeCloseTo(14 / 0.75, 9);
  });

  it("offer sliders whose defaults rebuild the game's rules", () => {
    expect(strikerRulesFrom(sliderDefaults(strikerParams))).toEqual(strikerRules);
    for (const q of strikerParams) {
      expect(q.key in strikerRules, q.key).toBe(true);
      expect(q.def).toBeGreaterThanOrEqual(q.min);
      expect(q.def).toBeLessThanOrEqual(q.max);
    }
  });
});
