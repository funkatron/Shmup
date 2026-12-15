import { describe, expect, it } from "vitest";
import {
  radarCrosses,
  radarForLevel,
  radarHalfAngle,
  radarNose,
  radarRange,
  radarSweep,
  splitVolley,
} from "./missile-radar";

const nose = { x: 180, y: 400 };
const half = radarHalfAngle();
// A whole pass of the line: anything inside the cone is crossed.
const swept = (target: { x: number; y: number }, radius: number) => radarCrosses(nose, target, radius, -half, half);

describe("missile radar cone", () => {
  it("reaches 40% of the playfield's height and spans 35 degrees", () => {
    expect(radarRange()).toBeCloseTo(192, 6);
    expect(half * 2).toBeCloseTo((35 * Math.PI) / 180, 6);
  });

  it("starts at the fighter's nose", () => {
    expect(radarNose({ x: 180, y: 412 })).toEqual(nose);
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

describe("missile radar sweep", () => {
  it("crosses the cone once a second and comes back", () => {
    expect(radarSweep(0).angle).toBeCloseTo(-half, 6);
    expect(radarSweep(0.5).angle).toBeCloseTo(0, 6);
    expect(radarSweep(1.5).angle).toBeCloseTo(0, 6);
    expect(radarSweep(0.25).direction).toBe(1);
    expect(radarSweep(1.25).direction).toBe(-1);
    expect(radarSweep(1.25).angle).toBeCloseTo(half / 2, 6);
  });

  it("times the pulse from the moment the line leaves an edge", () => {
    expect(radarSweep(2.3).passSeconds).toBeCloseTo(0.3, 6);
  });

  it("locks a target only when the line passes over it", () => {
    const target = { x: 180, y: 300 };
    expect(radarCrosses(nose, target, 10, -half, -half + 0.05)).toBe(false);
    expect(radarCrosses(nose, target, 10, -0.02, 0.02)).toBe(true);
    expect(radarCrosses(nose, target, 10, 0.02, -0.02)).toBe(true);
  });

  it("does not skip a small target between two frames", () => {
    expect(radarCrosses(nose, { x: 180, y: 250 }, 2, -0.2, 0.2)).toBe(true);
  });

  it("never locks a target outside the cone, even when the angles span its bearing", () => {
    expect(radarCrosses(nose, { x: 180, y: 100 }, 10, -half, half)).toBe(false);
    expect(radarCrosses(nose, { x: 180, y: 460 }, 10, -half, half)).toBe(false);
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

  it("widens from 20 to 50 degrees and sweeps from 1.2 s to 0.6 s", () => {
    expect([1, 2, 3, 4].map((level) => radarForLevel(level).coneDegrees)).toEqual([20, 30, 40, 50]);
    expect([1, 2, 3, 4].map((level) => radarForLevel(level).passSeconds)).toEqual([1.2, 1, 0.8, 0.6]);
  });

  it("holds out-of-range and malformed levels to the table", () => {
    expect(radarForLevel(0).coneDegrees).toBe(20);
    expect(radarForLevel(9).coneDegrees).toBe(50);
    expect(radarForLevel(Number.NaN).coneDegrees).toBe(20);
  });

  it("keeps the nose offset whatever the level", () => {
    expect(radarNose({ x: 180, y: 412 }, radarForLevel(4))).toEqual(nose);
  });

  it("locks a target at level 4 that level 1 cannot reach", () => {
    const far = { x: 180, y: 400 - 300 };
    const level1 = radarForLevel(1),
      level4 = radarForLevel(4);
    expect(radarCrosses(nose, far, 10, -radarHalfAngle(level1), radarHalfAngle(level1), level1)).toBe(false);
    expect(radarCrosses(nose, far, 10, -radarHalfAngle(level4), radarHalfAngle(level4), level4)).toBe(true);
  });

  it("sweeps a full pass in the level's time", () => {
    const level4 = radarForLevel(4);
    expect(radarSweep(0.6, level4).angle).toBeCloseTo(radarHalfAngle(level4), 6);
  });
});
