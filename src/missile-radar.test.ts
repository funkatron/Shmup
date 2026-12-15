import { describe, expect, it } from "vitest";
import {
  radarForLevel,
  radarHalfAngle,
  radarNose,
  radarRange,
  radarPulse,
  radarPulseSpan,
  radarReaches,
  splitVolley,
} from "./missile-radar";

const nose = { x: 180, y: 400 };
const half = radarHalfAngle();
// A whole pulse, from the nose to the rim: anything inside the cone is reached.
const swept = (target: { x: number; y: number }, radius: number) => radarReaches(nose, target, radius, 0, radarRange());

describe("missile radar cone", () => {
  it("reaches 40% of the playfield's height and spans 35 degrees", () => {
    expect(radarRange()).toBeCloseTo(192, 6);
    expect(half * 2).toBeCloseTo((35 * Math.PI) / 180, 6);
  });

  it("starts at the fighter's nose", () => {
    expect(radarNose({ x: 180, y: 428 })).toEqual(nose);
  });

  it("reaches a target straight ahead within range", () => {
    expect(swept({ x: 180, y: 300 }, 10)).toBe(true);
  });

  it("counts a target whose edge reaches into the cone", () => {
    expect(swept({ x: 180, y: 400 - 192 - 9 }, 10)).toBe(true);
    expect(swept({ x: 180, y: 400 - 192 - 11 }, 10)).toBe(false);
  });

  it("leaves out targets to the side and behind", () => {
    expect(swept({ x: 280, y: 300 }, 10)).toBe(false);
    expect(swept({ x: 180, y: 460 }, 10)).toBe(false);
  });
});

describe("missile radar pulse", () => {
  it("travels from the nose to the rim in 80% of a pulse, then rests there", () => {
    expect(radarPulse(0).radius).toBe(0);
    expect(radarPulse(0.4).radius).toBeCloseTo(96, 6);
    expect(radarPulse(0.8).radius).toBeCloseTo(192, 6);
    expect(radarPulse(0.9).radius).toBeCloseTo(192, 6);
  });

  it("starts again from the nose every second", () => {
    expect(radarPulse(1.2).index).toBe(1);
    expect(radarPulse(1.2).radius).toBeCloseTo(48, 6);
  });

  it("covers the distances it passed during a frame, from the nose when a new pulse starts", () => {
    expect(radarPulseSpan(0.4, 0.5)).toEqual([{ near: expect.closeTo(96, 6), far: expect.closeTo(120, 6) }]);
    expect(radarPulseSpan(0.95, 1.05).at(-1)).toEqual({ near: 0, far: expect.closeTo(12, 6) });
  });

  it("keeps the old pulse's run to the rim when a frame crosses into a new pulse", () => {
    // 0.7 s is 168 px out; the rim is 192 px. A target at 180 px is passed by the old pulse only.
    const spans = radarPulseSpan(0.7, 1.05);
    expect(spans[0]).toEqual({ near: expect.closeTo(168, 6), far: expect.closeTo(192, 6) });
    const target = { x: nose.x, y: nose.y - 180 };
    expect(spans.some(({ near, far }) => radarReaches(nose, target, 2, near, far))).toBe(true);
  });

  it("covers the whole range when a frame is longer than a pulse", () => {
    expect(radarPulseSpan(0.5, 2.6)).toEqual([{ near: 0, far: radarRange() }]);
  });

  it("locks a target only when the arc passes over it", () => {
    const target = { x: 180, y: 300 };
    expect(radarReaches(nose, target, 10, 40, 80)).toBe(false);
    expect(radarReaches(nose, target, 10, 95, 105)).toBe(true);
    expect(radarReaches(nose, target, 10, 120, 160)).toBe(false);
  });

  it("does not skip a small target between two frames", () => {
    expect(radarReaches(nose, { x: 180, y: 250 }, 2, 140, 160)).toBe(true);
  });

  it("never locks a target outside the cone, even when the arc spans its distance", () => {
    expect(radarReaches(nose, { x: 290, y: 330 }, 10, 0, 192)).toBe(false);
    expect(radarReaches(nose, { x: 180, y: 460 }, 10, 0, 192)).toBe(false);
  });
});

describe("splitting a volley among locks", () => {
  it("shares missiles among the locks in turn", () => {
    expect(splitVolley(6, ["a", "b", "c", "d"])).toEqual(["a", "b", "c", "d", "a", "b"]);
  });

  it("sends the whole volley at a single lock", () => {
    expect(splitVolley(3, ["a"])).toEqual(["a", "a", "a"]);
  });

  it("leaves every missile unguided without a lock", () => {
    expect(splitVolley(2, [])).toEqual([undefined, undefined]);
  });

  it("leaves later locks without a missile when the volley is smaller", () => {
    expect(splitVolley(2, ["a", "b", "c"])).toEqual(["a", "b"]);
  });
});

describe("radar by missile level", () => {
  it("reaches 40, 50, 60 and 70% of the playfield", () => {
    expect([1, 2, 3, 4].map((level) => radarRange(radarForLevel(level)))).toEqual(
      [192, 240, 288, 336].map((v) => expect.closeTo(v, 6)),
    );
  });

  it("widens from 20 to 50 degrees and pulses every 1.2 s down to 0.6 s", () => {
    expect([1, 2, 3, 4].map((level) => radarForLevel(level).coneDegrees)).toEqual([20, 30, 40, 50]);
    expect([1, 2, 3, 4].map((level) => radarForLevel(level).pulseSeconds)).toEqual([1.2, 1, 0.8, 0.6]);
  });

  it("holds out-of-range and malformed levels to the table", () => {
    expect(radarForLevel(0).coneDegrees).toBe(20);
    expect(radarForLevel(9).coneDegrees).toBe(50);
    expect(radarForLevel(Number.NaN).coneDegrees).toBe(20);
  });

  it("keeps the nose offset whatever the level", () => {
    expect(radarNose({ x: 180, y: 428 }, radarForLevel(4))).toEqual(nose);
  });

  it("locks a target at level 4 that level 1 cannot reach", () => {
    const far = { x: 180, y: 400 - 300 };
    const level1 = radarForLevel(1),
      level4 = radarForLevel(4);
    expect(radarReaches(nose, far, 10, 0, radarRange(level1), level1)).toBe(false);
    expect(radarReaches(nose, far, 10, 0, radarRange(level4), level4)).toBe(true);
  });

  it("pulses out to the rim in the level's time", () => {
    const level4 = radarForLevel(4);
    expect(radarPulse(0.6 * 0.8, level4).radius).toBeCloseTo(radarRange(level4), 6);
    expect(radarPulse(0.6, level4).index).toBe(1);
  });
});
