import { describe, expect, it } from "vitest";
import { sliderDefaults } from "./slider-param";
import {
  frigateFlareSeconds,
  frigateLauncherOffsets,
  frigateParams,
  frigatePosition,
  frigateReadyToFire,
  frigateRules,
  frigateRulesFrom,
  frigateSalvoAngles,
} from "./frigate";

const { duration: frigateDuration, transition: frigateTransition, height: frigateHeight } = frigateRules;

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = {
  ...frigateRules,
  hp: 10,
  pace: 70,
  height: 95,
  ignition: 0.4,
  spread: 60,
  missiles: 4,
  missileSpeed: 240,
};

// The game's path and salvo before they moved here (build 2cd236e), kept verbatim to prove nothing changed.
function oldFrigatePosition(age: number, mirrored: boolean) {
  const t = Math.max(0, Math.min(12, age));
  const x = 180 + 120 * Math.sin((t * 70) / 120);
  const entry = Math.min(1, t / 1.2);
  const exit = Math.max(0, (t - (12 - 1.2)) / 1.2);
  return { x: mirrored ? 360 - x : x, y: 95 - 150 * (1 - entry + exit * exit) };
}
const oldHeading = (aim: number, i: number) => aim + ((i / 3 - 0.5) * Math.PI) / 3;
const oldLauncherX = (i: number) => (i - 1.5) * 10;

describe("frigate encounter path", () => {
  it("flies the same path as before on both sides", () => {
    for (let age = -0.5; age <= 13; age += 0.01)
      for (const mirrored of [false, true]) {
        const now = frigatePosition(age, mirrored, previousRules);
        const before = oldFrigatePosition(age, mirrored);
        expect(now.x).toBeCloseTo(before.x, 9);
        expect(now.y).toBeCloseTo(before.y, 9);
      }
  });

  it("enters and retreats fully above the screen within the existing duration", () => {
    expect(frigatePosition(0, false).y).toBeLessThan(-15);
    expect(frigatePosition(frigateTransition, false).y).toBe(frigateHeight);
    expect(frigatePosition(frigateDuration - frigateTransition, false).y).toBe(frigateHeight);
    expect(frigatePosition(frigateDuration - 0.05, false).y).toBeLessThan(-15);
    expect(frigatePosition(frigateDuration, false).y).toBeLessThan(-15);
  });

  it("starts and ends above the screen at every patrol height the slider allows", () => {
    for (const height of [40, 75, 145, 240]) {
      const rules = { ...frigateRules, height };
      expect(frigatePosition(0, false, rules).y, `height ${height}`).toBeLessThan(-15);
      expect(frigatePosition(rules.duration, false, rules).y, `height ${height}`).toBeLessThan(-15);
    }
  });

  it("moves continuously during retreat, including mirrored encounters", () => {
    let previous = frigatePosition(frigateDuration - frigateTransition, false);
    for (let i = 1; i <= 120; i++) {
      const t = frigateDuration - frigateTransition + i * 0.01;
      const pos = frigatePosition(t, false);
      const mirror = frigatePosition(t, true);
      expect(pos.y).toBeLessThanOrEqual(previous.y);
      // No jump: a retreat from the 145 px patrol line climbs 200 px and peaks at 3.3 px per 10 ms.
      expect(Math.hypot(pos.x - previous.x, pos.y - previous.y)).toBeLessThan(4);
      expect(pos.x + mirror.x).toBeCloseTo(360);
      expect(pos.y).toBe(mirror.y);
      previous = pos;
    }
  });
});

describe("frigate salvo", () => {
  it("uses the numbers from Edward's Tune runs of 2026-12-18 and 2026-12-29", () => {
    expect(frigateRules).toMatchObject({ hp: 16, firstSalvo: 1.2, interval: 2, ignition: 0.5, missileSpeed: 220 });
    expect(frigateRules).toMatchObject({ height: 145, spread: 45, missiles: 3 });
  });

  it("launches four missiles from the same launchers and headings as before", () => {
    for (const aim of [-2, 0.3, Math.PI / 2, 2.8]) {
      const angles = frigateSalvoAngles(aim, previousRules);
      expect(angles).toHaveLength(4);
      angles.forEach((angle, i) => expect(angle).toBeCloseTo(oldHeading(aim, i), 12));
    }
    expect(frigateLauncherOffsets(previousRules)).toEqual([0, 1, 2, 3].map(oldLauncherX));
  });

  it("fires a single missile straight along the aim", () => {
    const one = { ...frigateRules, missiles: 1 };
    expect(frigateSalvoAngles(0.7, one)).toEqual([0.7]);
    expect(frigateLauncherOffsets(one)).toEqual([0]);
  });

  it("holds fire until its entry ends", () => {
    expect(frigateReadyToFire(1.19)).toBe(false);
    expect(frigateReadyToFire(1.2)).toBe(true);
    expect(frigateReadyToFire(2, { ...frigateRules, transition: 2.5 })).toBe(false);
  });

  it("still launches when the flare is tuned to zero", () => {
    expect(frigateFlareSeconds()).toBe(0.5);
    expect(frigateFlareSeconds({ ...frigateRules, ignition: 0 })).toBeGreaterThan(0);
  });

  it("rebuilds the game's rules from the slider defaults", () => {
    expect(frigateRulesFrom(sliderDefaults(frigateParams))).toEqual(frigateRules);
  });
});
