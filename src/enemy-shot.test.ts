import { describe, expect, it } from "vitest";
import {
  catchingDrone,
  distanceToSegment,
  droneCatchRadius,
  flyShot,
  shotHitsFighter,
  shotOffscreen,
} from "./enemy-shot";
import { droneGuardRadius, droneHitRadius, fighterShotRadius } from "./fighter-shape";

describe("enemy shots", () => {
  it("fly straight at their speed", () => {
    const shot = { x: 100, y: 50 };
    flyShot(shot, 30, 120, 0.5);
    expect(shot).toEqual({ x: 115, y: 110 });
  });

  it("are taken by the first drone in reach, with a wider reach while the drones guard", () => {
    const shot = { x: 100, y: 100 };
    const drones = [
      { x: 100, y: 100 + droneGuardRadius },
      { x: 100, y: 100 + droneHitRadius },
    ];
    expect(droneCatchRadius("Defensive")).toBe(droneGuardRadius);
    for (const mode of ["Ahead", "Free", "Roll", "Spread", "Trailing"] as const)
      expect(droneCatchRadius(mode)).toBe(droneHitRadius);
    expect(catchingDrone(drones, shot, droneCatchRadius("Defensive"))).toBe(0);
    expect(catchingDrone(drones, shot, droneCatchRadius("Ahead"))).toBe(1);
    expect(catchingDrone(drones, shot, droneHitRadius - 1)).toBe(-1);
    expect(catchingDrone([], shot, droneGuardRadius)).toBe(-1);
  });

  describe("against the fighter's hit circle", () => {
    const fighter = { x: 180, y: 400 };
    const hits = (from: [number, number], to: [number, number], radius = fighterShotRadius) =>
      shotHitsFighter({ x: from[0], y: from[1] }, { x: to[0], y: to[1] }, fighter, radius);

    it("hit when they stop on its edge and not short of it", () => {
      expect(hits([180, 370], [180, 400 - fighterShotRadius])).toBe(true);
      expect(hits([180, 370], [180, 400 - fighterShotRadius - 0.01])).toBe(false);
    });

    it("hit when they pass through and stop beyond it", () => {
      expect(hits([180, 370], [180, 430])).toBe(true);
      // A raider's shot in one 50 ms slice clips the circle's edge, with both ends outside it.
      expect(hits([195, 391], [195, 408.5])).toBe(true);
    });

    it("hit when they start inside it and stop outside", () => {
      expect(hits([180, 410], [180, 430])).toBe(true);
    });

    it("miss when they pass alongside, just outside it", () => {
      expect(hits([180 + fighterShotRadius + 0.01, 370], [180 + fighterShotRadius + 0.01, 430])).toBe(false);
    });

    it("miss when the circle lies ahead of or behind their path", () => {
      expect(hits([180, 340], [180, 370])).toBe(false);
      expect(hits([180, 430], [180, 460])).toBe(false);
    });

    it("are tested where they are when they have not moved", () => {
      expect(hits([190, 400], [190, 400])).toBe(true);
      expect(hits([200, 400], [200, 400])).toBe(false);
    });

    it("cannot skip a smaller circle", () => {
      expect(hits([180, 391], [180, 408.5], 4)).toBe(true);
      expect(hits([184.01, 391], [184.01, 408.5], 4)).toBe(false);
    });
  });

  it("measure the distance to the nearest point of a slanted path", () => {
    expect(distanceToSegment({ x: 0, y: 10 }, { x: 0, y: 0 }, { x: 10, y: 10 })).toBeCloseTo(Math.SQRT1_2 * 10, 6);
  });

  it("are gone only once more than 9 px past an edge", () => {
    for (const inside of [
      { x: -9, y: 0 },
      { x: 369, y: 480 },
      { x: 0, y: -9 },
      { x: 360, y: 489 },
    ])
      expect(shotOffscreen(inside)).toBe(false);
    for (const outside of [
      { x: -9.01, y: 0 },
      { x: 369.01, y: 0 },
      { x: 0, y: -9.01 },
      { x: 0, y: 489.01 },
    ])
      expect(shotOffscreen(outside)).toBe(true);
  });
});
