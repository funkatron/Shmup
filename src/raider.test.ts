import { describe, expect, it } from "vitest";
import { enemyWidths } from "./encounters";
import { raiderParams, raiderPosition, raiderRules, raiderRulesFrom, raiderShotAngles } from "./raider";
import { sliderDefaults } from "./slider-param";

// The raider path exactly as src/enemy-flight.ts wrote it before it moved here (build bb9b244),
// kept as the reference the shared module must match.
function previousGamePosition(age: number, mirrored: boolean) {
  const phase = age * 1.5;
  const x = 180 + 90 * Math.sin(phase * 0.75);
  const retreat = Math.max(0, Math.min(1, (age - 5.8) / 1.2));
  const patrolY = 65 + 210 * (0.5 - 0.5 * Math.cos(phase * 0.9)) - 140 * (1 - Math.min(1, age / 0.65));
  return { x: mirrored ? 360 - x : x, y: patrolY + (-55 - patrolY) * retreat * retreat };
}

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = { ...raiderRules, sweep: 90, pace: 1.5, top: 65, dive: 210, interval: 1 / 0.75, firstShot: 0.8 };

describe("the raider", () => {
  it("flies the game's previous path at every moment, on either side", () => {
    for (const mirrored of [false, true])
      for (let age = 0; age <= 7; age += 0.01) {
        const now = raiderPosition(age, mirrored, previousRules);
        const before = previousGamePosition(age, mirrored);
        expect(now.x).toBeCloseTo(before.x, 9);
        expect(now.y).toBeCloseTo(before.y, 9);
      }
  });

  it("starts and ends its loop fully above the playfield", () => {
    const half = enemyWidths.raider / 2;
    for (const mirrored of [true, false]) {
      expect(raiderPosition(0, mirrored).y).toBeLessThan(-half);
      expect(raiderPosition(raiderRules.duration - 0.01, mirrored).y).toBeLessThan(-half);
    }
  });

  it("uses the numbers from Edward's Tune runs of 2026-12-18 and 2026-12-29", () => {
    expect(raiderRules).toMatchObject({ hp: 6, duration: 7, firstShot: 1, shotSpeed: 220 });
    expect(raiderRules).toMatchObject({ sweep: 60, pace: 1.8, top: 45, dive: 220, interval: 2 });
  });

  it("fires one shot straight along the aim, as before", () => {
    expect(raiderShotAngles(0.7)).toEqual([0.7]);
  });

  it("spreads a tuned volley evenly around the aim", () => {
    const angles = raiderShotAngles(0, { ...raiderRules, shots: 3, spread: 20 });
    [-10, 0, 10].forEach((degrees, i) => expect(angles[i]).toBeCloseTo((degrees * Math.PI) / 180, 9));
  });

  it("offers sliders whose defaults rebuild the game's rules", () => {
    expect(raiderRulesFrom(sliderDefaults(raiderParams))).toEqual(raiderRules);
    for (const q of raiderParams) {
      expect(q.key in raiderRules, q.key).toBe(true);
      expect(q.def).toBeGreaterThanOrEqual(q.min);
      expect(q.def).toBeLessThanOrEqual(q.max);
    }
  });
});
