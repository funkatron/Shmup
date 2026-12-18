import { describe, expect, it } from "vitest";
import {
  firstStalkerWave,
  stalkerWaveSeconds,
  stalkerFanAngles,
  stalkerFirstCooldown,
  stalkerParams,
  stalkerPosition,
  stalkerRules,
  stalkerRulesFrom,
} from "./stalker";
import { sliderDefaults } from "./slider-param";
import { tuningLimits } from "./tuning";

// The stalker path exactly as src/main.ts wrote it before it moved here (build e828dc5),
// kept as the reference the shared module must match.
function previousGamePosition(stalkerAge: number, i: number, stalkerWave: number, speed: number) {
  const age = (stalkerAge - i * 0.5) * speed;
  const z = Math.min(1, age / 1.5) ** 2;
  const side = (i + stalkerWave) % 2 ? 1 : -1;
  const p = Math.max(0, age - 1.5);
  const exit = Math.max(0, (age - 7.35) / 0.65);
  const x = 180 + side * (15 + 85 * z) + 25 * Math.sin(p * 2) + side * exit * 200;
  const y = 70 + i * 25 + 55 * z + 12 * Math.sin(p * 3);
  return { x, y, z, exit, side, age };
}

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = {
  ...stalkerRules,
  hp: 8,
  approach: 1.5,
  weave: 25,
  stack: 25,
  firstShot: 0.4,
  stagger: 0.35,
  interval: 2,
  shots: 3,
  fanSpread: 20,
};

describe("stalkers", () => {
  it("fly the game's previous path at every moment, index, wave and speed", () => {
    for (const speed of [0.75, 1, 1.35, 2])
      for (let wave = 1; wave <= 3; wave++)
        for (let i = 0; i < 3; i++)
          for (let seconds = 0; seconds <= 12; seconds += 0.05) {
            const now = stalkerPosition(seconds, i, wave, speed, previousRules);
            const before = previousGamePosition(seconds, i, wave, speed);
            expect(now.x).toBeCloseTo(before.x, 9);
            expect(now.y).toBeCloseTo(before.y, 9);
            expect(now.z).toBeCloseTo(before.z, 9);
            expect(now.exit).toBeCloseTo(before.exit, 9);
            expect(now.side).toBe(before.side);
            expect(now.age).toBeCloseTo(before.age, 9);
          }
  });

  it("use the numbers from Edward's 2026-12-18 Tune run", () => {
    expect(stalkerRules).toMatchObject({ hp: 12, count: 3, interval: 3, shotSpeed: 220, shots: 3, fanSpread: 15 });
    expect(stalkerRules).toMatchObject({ approach: 2, weave: 40, stack: 60, firstShot: 0.3, stagger: 0.5 });
  });

  it("start each stalker's first cooldown as the game did", () => {
    // The game started each stalker's cooldown at 0.4 + i × 0.35.
    expect([0, 1, 2].map((i) => stalkerFirstCooldown(i, previousRules))).toEqual(
      [0.4, 0.75, 1.1].map((v) => expect.closeTo(v, 9)),
    );
  });

  it("fire the game's previous fan: three shots 10° apart around the aim", () => {
    const aim = 1.2;
    const angles = stalkerFanAngles(aim, previousRules);
    const before = [-1, 0, 1].map((j) => aim + (j * Math.PI) / 18);
    expect(angles).toHaveLength(3);
    angles.forEach((angle, i) => expect(angle).toBeCloseTo(before[i], 9));
  });

  it("fire a lone shot straight along the aim", () => {
    expect(stalkerFanAngles(0.5, { ...stalkerRules, shots: 1 })).toEqual([0.5]);
  });

  it("start on the game's first-wave sides and mirror the formation on the next wave", () => {
    // The game's first wave is wave 1, so stalker 0 flies on the right: (0 + 1) % 2 is odd.
    expect(stalkerPosition(3, 0, firstStalkerWave, 1).side).toBe(1);
    expect(stalkerPosition(3, 1, firstStalkerWave, 1).side).toBe(-1);
    expect(stalkerPosition(3, 0, firstStalkerWave + 1, 1).side).toBe(-1);
    // Only the offset from the centre flips; the weave is shared. Risen stalkers sit 15 + spread away.
    const offset = stalkerPosition(3, 0, 1, 1).x - stalkerPosition(3, 0, 2, 1).x;
    expect(offset).toBeCloseTo(2 * (15 + stalkerRules.spread), 6);
  });

  it("offer sliders whose defaults rebuild the game's rules", () => {
    expect(stalkerRulesFrom(sliderDefaults(stalkerParams))).toEqual(stalkerRules);
    for (const q of stalkerParams) {
      expect(q.key in stalkerRules, q.key).toBe(true);
      expect(q.def).toBeGreaterThanOrEqual(q.min);
      expect(q.def).toBeLessThanOrEqual(q.max);
    }
  });

  it("keep the game's 12-second waves with the shipped values at every tunable speed", () => {
    for (const speed of [tuningLimits.speed.min, 1, tuningLimits.speed.max]) expect(stalkerWaveSeconds(speed)).toBe(12);
  });

  it("hold the next wave until a tuned wave's last stalker has left", () => {
    const rules = { ...stalkerRules, duration: 16, count: 5 };
    const last = rules.count - 1;
    const wave = stalkerWaveSeconds(0.75, rules);
    // The last stalker is still on screen just before the next wave, and gone at it.
    expect(stalkerPosition(wave - 0.01, last, 1, 0.75, rules).age).toBeLessThan(rules.duration);
    expect(stalkerPosition(wave, last, 1, 0.75, rules).age).toBeCloseTo(rules.duration, 9);
  });
});
