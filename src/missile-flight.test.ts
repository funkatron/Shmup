import { describe, expect, it } from "vitest";
import {
  flyMissile,
  missileBearing,
  missileExhaustPower,
  missileRules,
  missileSpeed,
  missileStraighten,
  missileTurn,
  missileVolley,
  type MissileRules,
} from "./missile-flight";
import { pinRules } from "./test-rules";

pinRules();

const quarterTurn = Math.PI / 2;
const degrees = (value: number) => (value * Math.PI) / 180;

describe("missile volley", () => {
  it("launches 1, 2, 4 and 6 missiles at levels 1 to 4", () => {
    expect([1, 2, 3, 4].map((level) => missileVolley(level).length)).toEqual([1, 2, 4, 6]);
  });

  it("fans a volley across 140 degrees, centred straight ahead", () => {
    const volley = missileVolley(4);
    expect(volley[0].heading).toBeCloseTo(-degrees(70), 6);
    expect(volley[5].heading).toBeCloseTo(degrees(70), 6);
  });

  it("launches from rails under the wings, never from the nose", () => {
    const volley = missileVolley(4);
    expect(volley.map((m) => m.rail.x)).toEqual([-23, -18, -13, 13, 18, 23]);
    expect(volley.every((m) => m.rail.y > 0)).toBe(true);
    // The rails follow the swept wing: further out is further back.
    expect(volley[5].rail.y).toBeGreaterThan(volley[3].rail.y);
    expect(volley[0].rail.y).toBeCloseTo(volley[5].rail.y, 6);
  });

  it("fills the rails from the inside out, so smaller volleys leave from nearest the body", () => {
    expect(missileVolley(2).map((m) => m.rail.x)).toEqual([-13, 13]);
    expect(missileVolley(3).map((m) => m.rail.x)).toEqual([-18, -13, 13, 18]);
  });

  it("adds an outer layer at each level: ±14°, then ±42°, then ±70°", () => {
    const headings = (level: number) => missileVolley(level).map((m) => Math.round((m.heading * 180) / Math.PI));
    expect(headings(2)).toEqual([-14, 14]);
    expect(headings(3)).toEqual([-42, -14, 14, 42]);
    expect(headings(4)).toEqual([-70, -42, -14, 14, 42, 70]);
  });

  it("fires by itself while a lock is held, unless that is turned off", () => {
    expect(missileRules.fireOnLock).toBe(true);
  });

  it("sends a lone missile straight ahead from the inner rail of the wing it is given", () => {
    expect(missileVolley(1)).toEqual([{ rail: { x: 13, y: 1 }, heading: 0 }]);
    expect(missileVolley(1, undefined, -1)[0].rail.x).toBe(-13);
  });

  it("treats a level past the last as the last", () => {
    expect(missileVolley(9).length).toBe(6);
  });
});

describe("missile speed", () => {
  it("leaves the rail at a quarter of cruise speed and reaches 700 px/s in 0.8 s", () => {
    expect(missileSpeed(0)).toBeCloseTo(175, 6);
    expect(missileSpeed(0.4)).toBeCloseTo(437.5, 6);
    expect(missileSpeed(0.8)).toBeCloseTo(700, 6);
    expect(missileSpeed(2)).toBeCloseTo(700, 6);
  });

  it("cruises at once when there is no acceleration time", () => {
    expect(missileSpeed(0, { ...missileRules, accelerationSeconds: 0 })).toBeCloseTo(700, 6);
  });
});

describe("missile homing", () => {
  it("measures bearings with 0 up and clockwise positive", () => {
    expect(missileBearing({ x: 0, y: 0 }, { x: 0, y: -10 })).toBeCloseTo(0, 6);
    expect(missileBearing({ x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(quarterTurn, 6);
  });

  it("turns at most 360 degrees a second", () => {
    expect(missileTurn(0, quarterTurn, 0.1)).toBeCloseTo(degrees(36), 6);
    expect(missileTurn(0, -quarterTurn, 0.1)).toBeCloseTo(-degrees(36), 6);
  });

  it("stops on the bearing instead of turning past it", () => {
    expect(missileTurn(0, 0.05, 0.1)).toBeCloseTo(0.05, 6);
  });

  it("turns the short way round", () => {
    expect(missileTurn(3, -3, 0.01)).toBeGreaterThan(3);
  });
});

describe("missile exhaust", () => {
  it("grows through ignition, peaks at double as the missile leaves, then settles", () => {
    expect(missileExhaustPower(0)).toBeCloseTo(1, 6);
    expect(missileExhaustPower(0.15)).toBeCloseTo(1.5, 6);
    expect(missileExhaustPower(0.3)).toBeCloseTo(2, 6);
    expect(missileExhaustPower(0.3 + 0.25)).toBeCloseTo(1.5, 6);
    expect(missileExhaustPower(1)).toBeCloseTo(1, 6);
  });

  it("stays steady when ignition and the fade take no time", () => {
    const instant: MissileRules = { ...missileRules, ignitionSeconds: 0, boostFadeSeconds: 0 };
    expect(missileExhaustPower(0, instant)).toBe(1);
  });
});

describe("missiles without a lock", () => {
  const outer = degrees(70);

  it("keep their fan heading until the straighten delay", () => {
    expect(missileStraighten(outer, 0.1, 1 / 60)).toBe(outer);
  });

  it("then turn back toward straight ahead at the straighten rate", () => {
    expect(missileStraighten(outer, 0.3, 0.1)).toBeCloseTo(degrees(70 - 24), 6);
    expect(missileStraighten(-outer, 0.3, 0.1)).toBeCloseTo(-degrees(70 - 24), 6);
  });

  it("fly straight ahead once turned, without overshooting", () => {
    expect(missileStraighten(degrees(1), 0.5, 0.1)).toBeCloseTo(0, 6);
  });

  it("straighten a whole 70 degree fan in about 0.3 s after the delay", () => {
    let rotation = outer;
    for (let t = 0; t < 0.25 + 0.35; t += 1 / 60) rotation = missileStraighten(rotation, t, 1 / 60);
    expect(rotation).toBeCloseTo(0, 6);
  });

  it("keep fanning out when straightening is turned off", () => {
    const fanOnly: MissileRules = { ...missileRules, straightenDegreesPerSecond: 0 };
    expect(missileStraighten(outer, 2, 0.1, fanOnly)).toBe(outer);
  });
});

describe("a missile in flight", () => {
  const ship = { x: 180, y: 400 };
  const step = 1 / 60;
  const launched = () => ({
    shot: { x: 0, y: 0, rotation: 0 },
    missile: { age: 0, rail: { x: 20, y: 5 }, heading: degrees(40) },
  });
  /** Where a missile is, and points, at `seconds` old. */
  const fly = (seconds: number, aim?: () => { x: number; y: number } | undefined) => {
    const { shot, missile } = launched();
    while (missile.age < seconds) flyMissile(shot, missile, ship, step, aim);
    return shot;
  };

  it("rides its rail on a moving fighter, nose up, until its motor is lit", () => {
    const { shot, missile } = launched();
    for (const x of [180, 190, 200]) {
      expect(flyMissile(shot, missile, { x, y: 400 }, step)).toBe(false);
      expect(shot).toEqual({ x: x + 20, y: 405, rotation: 0 });
    }
  });

  it("leaves on its heading, and with nothing to aim at straightens", () => {
    const early = fly(missileRules.ignitionSeconds + 0.05);
    expect(early.rotation).toBeCloseTo(degrees(40));
    expect(early.x).toBeGreaterThan(200);
    expect(early.y).toBeLessThan(405);
    expect(fly(missileRules.ignitionSeconds + 1.5).rotation).toBeCloseTo(0);
  });

  it("turns toward what it aims at, which it asks for only once it has left", () => {
    let asked = 0;
    const target = () => {
      asked++;
      return { x: 0, y: 300 };
    };
    fly(missileRules.ignitionSeconds - 2 * step, target);
    expect(asked).toBe(0);
    expect(fly(missileRules.ignitionSeconds + 0.3, target).rotation).toBeLessThan(0);
  });
});
