import { describe, expect, it } from "vitest";
import {
  missileBearing,
  missileExhaustPower,
  missileRules,
  missileSpeed,
  missileTurn,
  missileVolley,
  type MissileRules,
} from "./missile-flight";

const quarterTurn = Math.PI / 2;

describe("missile volley", () => {
  it("launches 2, 3, 4 and 6 missiles at levels 1 to 4", () => {
    expect([1, 2, 3, 4].map((level) => missileVolley(level).length)).toEqual([2, 3, 4, 6]);
  });

  it("fans a volley across 90 degrees, centred straight ahead", () => {
    const volley = missileVolley(4);
    expect(volley[0].heading).toBeCloseTo(-quarterTurn / 2, 6);
    expect(volley[5].heading).toBeCloseTo(quarterTurn / 2, 6);
    expect(volley[0].offset).toBeCloseTo(-17.5, 6);
    expect(volley[0].offset + volley[5].offset).toBeCloseTo(0, 6);
  });

  it("sends a lone missile straight ahead from the centre of the rail", () => {
    const single: MissileRules = { ...missileRules, volleyCounts: [1, 1, 1, 1] };
    expect(missileVolley(1, single)).toEqual([{ offset: 0, heading: 0 }]);
  });

  it("treats a level past the last as the last", () => {
    expect(missileVolley(9).length).toBe(6);
  });
});

describe("missile speed", () => {
  it("leaves the rail at a quarter of cruise speed and reaches 400 px/s in 0.18 s", () => {
    expect(missileSpeed(0)).toBeCloseTo(100, 6);
    expect(missileSpeed(0.09)).toBeCloseTo(250, 6);
    expect(missileSpeed(0.18)).toBeCloseTo(400, 6);
    expect(missileSpeed(2)).toBeCloseTo(400, 6);
  });

  it("cruises at once when there is no acceleration time", () => {
    expect(missileSpeed(0, { ...missileRules, accelerationSeconds: 0 })).toBeCloseTo(400, 6);
  });
});

describe("missile homing", () => {
  it("measures bearings with 0 up and clockwise positive", () => {
    expect(missileBearing({ x: 0, y: 0 }, { x: 0, y: -10 })).toBeCloseTo(0, 6);
    expect(missileBearing({ x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(quarterTurn, 6);
  });

  it("turns at most 180 degrees a second", () => {
    expect(missileTurn(0, quarterTurn, 0.1)).toBeCloseTo(Math.PI * 0.1, 6);
    expect(missileTurn(0, -quarterTurn, 0.1)).toBeCloseTo(-Math.PI * 0.1, 6);
  });

  it("stops on the bearing instead of turning past it", () => {
    expect(missileTurn(0, 0.05, 0.1)).toBeCloseTo(0.05, 6);
  });

  it("turns the short way round", () => {
    expect(missileTurn(3, -3, 0.01)).toBeGreaterThan(3);
  });
});

describe("missile exhaust", () => {
  it("grows through ignition, peaks as the missile leaves, then settles", () => {
    expect(missileExhaustPower(0)).toBeCloseTo(1, 6);
    expect(missileExhaustPower(0.1)).toBeCloseTo(1.75, 6);
    expect(missileExhaustPower(0.2)).toBeCloseTo(2.5, 6);
    expect(missileExhaustPower(0.2 + 0.175)).toBeCloseTo(1.75, 6);
    expect(missileExhaustPower(1)).toBeCloseTo(1, 6);
  });

  it("stays steady when ignition and the fade take no time", () => {
    const instant: MissileRules = { ...missileRules, ignitionSeconds: 0, boostFadeSeconds: 0 };
    expect(missileExhaustPower(0, instant)).toBe(1);
  });
});
