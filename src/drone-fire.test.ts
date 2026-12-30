import { describe, expect, it } from "vitest";
import { beamEnd, beamGone, beamHeading, droneRules, droneVolley, stepBeam, type BeamFlight } from "./drone-fire";
import { playfieldHeight } from "./resolution";
import { pinRules } from "./test-rules";

pinRules();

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
    const volleys = run(6.5 * droneRules.volleySeconds, () => true);
    expect(volleys).toHaveLength(7);
    expect(volleys[0]).toBe(0);
    for (let i = 1; i < volleys.length; i++) expect(volleys[i] - volleys[i - 1]).toBeCloseTo(0.5, 1);
  });

  it("do not fire while the cannon is released", () => {
    expect(run(3, () => false)).toEqual([]);
  });

  it("cannot be fired faster by tapping the cannon", () => {
    const tapping = run(3, (t) => t % 0.2 < 0.1);
    expect(tapping.length).toBeLessThanOrEqual(3 / droneRules.volleySeconds);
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
  it("fire a 240 px beam that travels 1800 px a second, every half second (Edward's 2026-12-18 Tune run)", () => {
    expect(droneRules).toMatchObject({ volleySeconds: 0.5, lengthShare: 0.5, speedShare: 3.75, damage: 2 });
  });

  it("use the given volley time", () => {
    expect(droneVolley(0, 1 / 60, true, () => 1, { ...droneRules, volleySeconds: 0.5 })).toBe(0.5);
  });

  it("send a Defensive drone to ram a shot within 32 px of the fighter's centre", () => {
    expect(droneRules.ramRadius).toBe(32);
  });
});

describe("beam flight", () => {
  const length = playfieldHeight * droneRules.lengthShare;
  const perFrame = (playfieldHeight * droneRules.speedShare) / 60;
  const upward = (): BeamFlight => ({ x: 100, y: 400, dx: 0, dy: -1, distance: 0 });

  it("grows from the drone until it reaches its length, then travels at that length", () => {
    const beam = upward();
    let span = stepBeam(beam, undefined, 1 / 60);
    expect(span.tail).toEqual({ x: 100, y: 400 });
    expect(span.head.y).toBeCloseTo(400 - perFrame, 9);
    for (let i = 0; i < 30; i++) span = stepBeam(beam, undefined, 1 / 60);
    expect(span.tail.y - span.head.y).toBeCloseTo(length, 9);
  });

  it("sweeps from last frame's tail so nothing it passed over is skipped", () => {
    const beam = { ...upward(), distance: length + 50 };
    const span = stepBeam(beam, undefined, 1 / 60);
    expect(span.sweptTail.y).toBeCloseTo(400 - 50, 9);
    expect(span.tail.y).toBeCloseTo(400 - 50 - perFrame, 9);
  });

  it("slides sideways with its drone but keeps its heading and forward travel", () => {
    const beam = { ...upward(), distance: 100 };
    const span = stepBeam(beam, { x: 130, y: 380 }, 1 / 60);
    expect(beam.x).toBeCloseTo(130, 9);
    expect(beam.y).toBeCloseTo(400, 9);
    expect(beam.distance).toBeCloseTo(100 + perFrame, 9);
    expect(span.head.x).toBeCloseTo(130, 9);
  });

  it("stays on its line once its drone is gone", () => {
    const beam = { ...upward(), distance: 100 };
    stepBeam(beam, undefined, 1 / 60);
    expect(beam.x).toBe(100);
  });

  it("stops at a wall the given share of the way along this frame's sweep", () => {
    const span = { head: { x: 0, y: 0 }, tail: { x: 0, y: 50 }, sweptTail: { x: 0, y: 100 } };
    expect(beamEnd(span, undefined)).toBe(span.head);
    expect(beamEnd(span, 0.25)).toEqual({ x: 0, y: 75 });
  });

  it("is gone at a wall, once wholly off any side, or once run out, and not while any part is on screen", () => {
    const beam = { ...upward(), distance: 300 };
    const span = (tailY: number, headY: number, x = 100) => ({
      head: { x, y: headY },
      tail: { x, y: tailY },
      sweptTail: { x, y: tailY },
    });
    expect(beamGone(beam, span(200, -40), false)).toBe(false);
    expect(beamGone(beam, span(200, -40), true)).toBe(true);
    expect(beamGone(beam, span(-21, -261), false)).toBe(true);
    expect(beamGone(beam, span(-19, -259), false)).toBe(false);
    expect(beamGone(beam, span(200, 100, 381), false)).toBe(true);
    expect(beamGone(beam, span(200, 100, -21), false)).toBe(true);
    expect(beamGone(beam, span(520, 501), false)).toBe(true);
    expect(beamGone({ ...beam, distance: length + 1201 }, span(200, 100), false)).toBe(true);
  });
});
