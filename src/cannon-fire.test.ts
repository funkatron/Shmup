import { describe, expect, it } from "vitest";
import {
  cannonPod,
  cannonPods,
  cannonRules,
  cannonTrigger,
  cannonVolley,
  restedCannon,
  type CannonTrigger,
} from "./cannon-fire";
import { pinRules } from "./test-rules";

pinRules();

const ship = { x: 180, y: 400 };
const volley = (level: number) => cannonVolley(level, ship, cannonPods(level, ship));
const degrees = (radians: number) => (radians * 180) / Math.PI;

describe("cannon", () => {
  it("fires eight bolts a second at 1500 px/s, each dealing 1 damage", () => {
    expect(cannonRules.shotsPerSecond).toBe(8);
    expect(cannonRules.speed).toBe(1500);
    expect(cannonRules.damage).toBe(1);
  });

  it("draws each bolt as a 41 px streak", () => {
    expect(cannonRules.boltLength).toBe(41);
  });

  it("adds a barrel at each level: nose, right pod, left pod, then twin nose barrels", () => {
    expect([1, 2, 3, 4].map((level) => volley(level).length)).toEqual([1, 2, 3, 4]);
    expect(volley(1)[0]).toEqual({ x: 180, y: 372, angle: 0 });
    expect(volley(2).map((bolt) => bolt.x)).toEqual([180, 192]);
    expect(volley(3).map((bolt) => bolt.x)).toEqual([168, 180, 192]);
    expect(volley(4).map((bolt) => bolt.x)).toEqual([168, 175.5, 184.5, 192]);
  });

  it("fans the bolts 5 degrees from left to right", () => {
    const angles = volley(3).map((bolt) => degrees(bolt.angle));
    expect(angles[0]).toBeCloseTo(-2.5, 6);
    expect(angles[1]).toBeCloseTo(0, 6);
    expect(angles[2]).toBeCloseTo(2.5, 6);
  });

  it("fires pod bolts from just above each pod", () => {
    const right = volley(2)[1];
    expect(right.y).toBe(ship.y + cannonRules.podDrop - cannonRules.podMuzzle);
  });

  it("keeps a pod on the playfield when the fighter hugs an edge", () => {
    expect(cannonPod({ x: 346, y: 400 }, 1).x).toBe(356);
    expect(cannonPod({ x: 14, y: 400 }, -1).x).toBe(4);
  });

  it("fires only from the nose when the pods are hidden", () => {
    expect(cannonVolley(3, ship, []).map((bolt) => bolt.x)).toEqual([180]);
  });
});

/** Volleys fired over `frames` steps of 1/60 s, with the button down whenever `held(frame)` says so. */
function volleys(frames: number, held: (frame: number) => boolean, from: CannonTrigger = restedCannon) {
  let trigger = from;
  let fired = 0;
  for (let frame = 0; frame < frames; frame++) {
    const step = cannonTrigger(trigger, held(frame), 1 / 60);
    trigger = step;
    if (step.fires) fired++;
  }
  return { fired, trigger };
}

describe("cannonTrigger", () => {
  it("fires at once on the first press, then at the cannon's rate while held", () => {
    expect(cannonTrigger(restedCannon, true, 1 / 60).fires).toBe(true);
    expect(volleys(60, () => true).fired).toBe(cannonRules.shotsPerSecond);
    // Two seconds, so a rate that drifts low or high over time shows.
    expect(volleys(120, () => true).fired).toBe(2 * cannonRules.shotsPerSecond);
  });

  it("holds fire while the button is up", () => {
    expect(volleys(60, () => false).fired).toBe(0);
  });

  it("gives tapping no more volleys than holding", () => {
    const heldCount = volleys(120, () => true).fired;
    for (const period of [2, 3, 4, 6]) {
      expect(volleys(120, (frame) => frame % period === 0).fired).toBeLessThanOrEqual(heldCount);
    }
  });

  it("remembers a tap made between volleys and fires it when the cannon is ready", () => {
    // Ten one-frame taps a second: every tap fires until the taps outrun the cannon's rate.
    const tenASecond = volleys(120, (frame) => frame % 6 === 0).fired;
    expect(tenASecond).toBeGreaterThanOrEqual(2 * cannonRules.shotsPerSecond - 1);
    // Slower than the cannon's rate, every tap is a volley.
    expect(volleys(120, (frame) => frame % 10 === 0).fired).toBe(12);
  });

  it("banks nothing while resting: after a long rest it fires once, not a burst", () => {
    const rested = volleys(60, () => false, cannonTrigger(restedCannon, true, 1 / 60)).trigger;
    expect(volleys(7, () => true, rested).fired).toBe(1);
  });
});
