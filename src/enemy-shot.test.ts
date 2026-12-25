import { describe, expect, it } from "vitest";
import { catchingDrone, droneCatchRadius, flyShot, shotHitsFighter, shotOffscreen } from "./enemy-shot";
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

  it("hit the fighter on the edge of its hit circle and not beyond", () => {
    const fighter = { x: 180, y: 400 };
    expect(shotHitsFighter({ x: 180 + fighterShotRadius, y: 400 }, fighter)).toBe(true);
    expect(shotHitsFighter({ x: 180 + fighterShotRadius + 0.01, y: 400 }, fighter)).toBe(false);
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
