import { describe, expect, it } from "vitest";
import { beamHeading, droneRules, droneVolley, droneVolleyInterval } from "./drone-fire";

// Runs the volley timer at 60 frames per second and records when volleys fire.
function run(seconds: number, held: (t: number) => boolean, dronesReady: (t: number) => number = () => 4) {
  const frame = 1 / 60;
  const volleys: number[] = [];
  let cooldown = 0;
  for (let i = 0; i * frame < seconds; i++) {
    const t = i * frame;
    cooldown = droneVolley(cooldown, frame, held(t), () => {
      const fired = dronesReady(t);
      if (fired) volleys.push(+t.toFixed(2));
      return fired;
    });
  }
  return volleys;
}

describe("drone volleys", () => {
  it("fire together as soon as the cannon is held, then once per interval", () => {
    expect(droneVolleyInterval).toBe(1);
    const volleys = run(3.5, () => true);
    expect(volleys).toHaveLength(4);
    expect(volleys[0]).toBe(0);
    for (let i = 1; i < volleys.length; i++) expect(volleys[i] - volleys[i - 1]).toBeCloseTo(1, 1);
  });

  it("do not fire while the cannon is released", () => {
    expect(run(3, () => false)).toEqual([]);
  });

  it("cannot be fired faster by tapping the cannon", () => {
    const tapping = run(3, (t) => t % 0.2 < 0.1);
    expect(tapping.length).toBeLessThanOrEqual(3);
  });

  it("fire as soon as a drone has a target when none did at first", () => {
    const volleys = run(
      1,
      () => true,
      (t) => (t >= 0.5 ? 1 : 0),
    );
    expect(volleys[0]).toBeCloseTo(0.5, 1);
  });
});

describe("beam heading", () => {
  it("follows the drone's facing in every direction, including backward", () => {
    const up = beamHeading(0),
      right = beamHeading(Math.PI / 2),
      rearRight = beamHeading((3 * Math.PI) / 4);
    expect(up.dx).toBeCloseTo(0);
    expect(up.dy).toBeCloseTo(-1);
    expect(right.dx).toBeCloseTo(1);
    expect(right.dy).toBeCloseTo(0);
    expect(rearRight.dx).toBeGreaterThan(0);
    expect(rearRight.dy).toBeGreaterThan(0);
    expect(Math.hypot(rearRight.dx, rearRight.dy)).toBeCloseTo(1);
  });
});

describe("drone beam rules", () => {
  it("fire a beam 70% of the playfield long that travels two playfield heights a second", () => {
    expect(droneRules).toMatchObject({ volleySeconds: 1, lengthShare: 0.7, speedShare: 2, damage: 1 });
  });

  it("use the given volley time", () => {
    expect(droneVolley(0, 1 / 60, true, () => 1, { ...droneRules, volleySeconds: 0.5 })).toBe(0.5);
  });
});
