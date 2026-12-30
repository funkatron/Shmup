import { describe, expect, it } from "vitest";
import {
  strikerFirstCooldown,
  strikerFlightSeconds,
  strikerGoneY,
  strikerLane,
  strikerPosition,
  strikerRules,
  strikerWaveSeconds,
} from "./striker";
import { tuningLimits } from "./tuning";
import { pinRules } from "./test-rules";

pinRules();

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
  it("fly the game's previous path in every lane, until it used to dash off", () => {
    for (const direction of [1])
      for (let lane = -3; lane <= 3; lane++)
        for (let age = 0; age < 5.3; age += 0.02) {
          const now = strikerPosition(age, lane, direction, previousRules);
          const before = previousGamePosition(age, lane, direction);
          expect(now.x).toBeCloseTo(before.x, 9);
          expect(now.y).toBeCloseTo(before.y, 9);
          expect(now.entry).toBeCloseTo(before.entry, 9);
        }
  });

  it("place lanes and first cooldowns as the game did", () => {
    // The game used lanes i - 3 and first cooldowns 1.2 + i × 0.16.
    expect([0, 3, 6].map((i) => strikerLane(i, previousRules))).toEqual([-3, 0, 3]);
    expect(strikerFirstCooldown(6, previousRules)).toBeCloseTo(1.2 + 6 * 0.16, 9);
  });

  // Edward, 2026-12-30: "make sure that strikers don't speed across the screen when they exit".
  it.each([
    ["as shipped", {}],
    ["out of time half way down", { duration: 3 }],
    ["tuned to hover", { descent: 0 }],
  ])("leave by the foot of the screen, never by a side or in a dash, %s", (_, tuned) => {
    const rules = { ...strikerRules, ...tuned };
    const outer = (rules.count - 1) / 2;
    for (const direction of [1, -1])
      for (let lane = -outer; lane <= outer; lane++) {
        let before = strikerPosition(1.1 / rules.pace, lane, direction, rules);
        for (let age = 1.1 / rules.pace + 1 / 60; age < strikerFlightSeconds(rules); age += 1 / 60) {
          const now = strikerPosition(age, lane, direction, rules);
          expect(Math.abs(now.x - before.x) * 60).toBeLessThanOrEqual(
            rules.weave * rules.weaveRate * rules.pace + 1e-6,
          );
          expect((now.y - before.y) * 60).toBeLessThanOrEqual(Math.max(84, rules.descent * rules.pace) + 1e-6);
          expect(Math.abs(now.x - 180 - lane * rules.lane)).toBeLessThanOrEqual(rules.weave + 1e-6);
          before = now;
        }
        expect(strikerPosition(strikerFlightSeconds(rules) + 0.1, lane, direction, rules).y).toBeGreaterThan(
          strikerGoneY,
        );
      }
  });

  it("keep the game's 12-second squadrons with the shipped values at every tunable speed", () => {
    for (const speed of [tuningLimits.speed.min, 1, tuningLimits.speed.max]) expect(strikerWaveSeconds(speed)).toBe(12);
  });

  it("hold the next squadron until a long tuned one has left", () => {
    expect(strikerWaveSeconds(0.5, { ...strikerRules, duration: 14, descent: 20 })).toBeGreaterThan(14 / 0.5);
  });
});
