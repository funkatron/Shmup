import { describe, expect, it } from "vitest";
import { sliderDefaults } from "./slider-param";
import {
  scoutFanAngles,
  scoutOnScreen,
  scoutParams,
  scoutPosition,
  scoutProgress,
  scoutRules,
  scoutRulesFrom,
} from "./scout";

// The game's scout path and fan before they moved here (build 3bf507b), kept verbatim to prove nothing changed.
function oldScout(
  fromRight: boolean,
  speed: number,
  age: number,
  bend: number,
  arcs: number,
  depth: number,
  altitude: number,
) {
  const progress = -16 + (fromRight ? 148 : 102) * speed * age;
  const arc = bend * Math.sin((arcs * Math.PI * progress) / 360);
  return {
    progress,
    onScreen: progress <= 376,
    x: fromRight ? 360 - progress : progress,
    y: depth + altitude + (fromRight ? 300 - 24 * arc : 211 + 42 * arc),
  };
}
const oldOffsets = [-0.34, 0, 0.34];

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = {
  ...scoutRules,
  rateLeft: 102,
  rateRight: 148,
  fanShots: 3,
  fanSpread: (0.68 * 180) / Math.PI,
  shotSpeed: 120,
  fanDelay: 1.2,
};

describe("scout path", () => {
  it("crosses on the same path as before from both sides, at every district bend", () => {
    for (const fromRight of [false, true])
      for (const speed of [0.75, 1, 2])
        for (const [bend, arcs, depth] of [
          [1, 1, 0],
          [1.9, 2, -66],
          [1.4, 1, -24],
        ])
          for (const altitude of [0, -58])
            for (let age = 0; age <= 6; age += 0.05) {
              const before = oldScout(fromRight, speed, age, bend, arcs, depth, altitude);
              const progress = scoutProgress(age * speed, fromRight, previousRules);
              const now = scoutPosition(progress, fromRight, { bend, arcs, depth }, altitude);
              expect(progress).toBeCloseTo(before.progress, 9);
              expect(scoutOnScreen(progress)).toBe(before.onScreen);
              expect(now.x).toBeCloseTo(before.x, 9);
              expect(now.y).toBeCloseTo(before.y, 9);
            }
  });
});

describe("scout fan", () => {
  it("fires the same three shots as before", () => {
    for (const aim of [-2, 0.4, Math.PI / 2]) {
      const angles = scoutFanAngles(aim, previousRules);
      expect(angles).toHaveLength(3);
      angles.forEach((angle, i) => expect(angle).toBeCloseTo(aim + oldOffsets[i], 12));
    }
  });

  it("fires nothing when tuned to no shots, and one shot straight along the aim", () => {
    expect(scoutFanAngles(1, { ...scoutRules, fanShots: 0 })).toEqual([]);
    expect(scoutFanAngles(1, { ...scoutRules, fanShots: 1 })).toEqual([1]);
  });

  it("uses the numbers from Edward's Tune runs of 2026-12-18 and 2026-12-29", () => {
    expect(scoutRules).toMatchObject({ rateLeft: 130, rateRight: 140, fanDelay: 4, fanShots: 0, safe: 90 });
    expect(scoutRules).toMatchObject({ fanSpread: 25, shotSpeed: 200 });
  });

  it("rebuilds the game's rules from the slider defaults", () => {
    expect(scoutRulesFrom(sliderDefaults(scoutParams))).toEqual(scoutRules);
  });
});
