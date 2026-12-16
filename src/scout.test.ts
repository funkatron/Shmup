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
              const progress = scoutProgress(age * speed, fromRight);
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
      const angles = scoutFanAngles(aim);
      expect(angles).toHaveLength(3);
      angles.forEach((angle, i) => expect(angle).toBeCloseTo(aim + oldOffsets[i], 12));
    }
  });

  it("fires nothing when tuned to no shots, and one shot straight along the aim", () => {
    expect(scoutFanAngles(1, { ...scoutRules, fanShots: 0 })).toEqual([]);
    expect(scoutFanAngles(1, { ...scoutRules, fanShots: 1 })).toEqual([1]);
  });

  it("keeps the game's numbers", () => {
    expect(scoutRules).toMatchObject({ fanDelay: 1.2, shotSpeed: 120, safe: 90 });
  });

  it("rebuilds the game's rules from the slider defaults", () => {
    expect(scoutRulesFrom(sliderDefaults(scoutParams))).toEqual(scoutRules);
  });
});
