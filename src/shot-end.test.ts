import { describe, expect, it } from "vitest";
import { recordingInk } from "./handlers/test-context";
import { addShotEnd, drawShotEnd, shotEndCentre, shotEndRules, stepShotEnds, type ShotEnd } from "./shot-end";

const end = (kind: ShotEnd["kind"], age = 0): ShotEnd => ({ kind, x: 100, y: 200, vx: 60, vy: 180, age });
const drawn = (shown: ShotEnd) => {
  const calls: unknown[][] = [];
  drawShotEnd(recordingInk(calls), shown);
  return calls;
};

describe("where a projectile is destroyed", () => {
  it("leaves an energy shot's sphere where it was", () => {
    expect(shotEndCentre(end("energy", 0.3))).toEqual({ x: 100, y: 200 });
  });

  it("carries a missile's explosion on along its path, slowing", () => {
    const at = (age: number) => shotEndCentre(end("missile", age)).y - 200;
    expect(at(0)).toBe(0);
    expect(at(0.1)).toBeGreaterThan(0);
    expect(at(0.2) - at(0.1)).toBeLessThan(at(0.1));
    expect(at(0.2)).toBeGreaterThan(at(0.1));
    const { x } = shotEndCentre(end("missile", 0.2));
    // Sideways and downward in the proportion it was flying.
    expect((x - 100) / at(0.2)).toBeCloseTo(60 / 180);
  });

  it("keeps a fast missile's explosion near where it hit", () => {
    const fast = { ...end("missile", shotEndRules.seconds.missile), vx: 0, vy: -700 };
    const drift = 200 - shotEndCentre(fast).y;
    expect(drift).toBeGreaterThan(shotEndRules.mostDrift / 2);
    expect(drift).toBeLessThanOrEqual(shotEndRules.mostDrift);
  });

  it("shows for its time, then goes", () => {
    for (const kind of ["energy", "missile"] as const) {
      const seconds = shotEndRules.seconds[kind];
      expect(stepShotEnds([end(kind)], seconds * 0.9)).toHaveLength(1);
      expect(stepShotEnds([end(kind)], seconds)).toEqual([]);
    }
  });

  it("drops the oldest when too many show at once", () => {
    const ends: ShotEnd[] = [];
    for (let x = 0; x < shotEndRules.most + 2; x++) addShotEnd(ends, "energy", { x, y: 0 });
    expect(ends).toHaveLength(shotEndRules.most);
    expect(ends[0].x).toBe(2);
  });

  it("throws sparks from a missile and none from an energy shot", () => {
    const sparks = (kind: ShotEnd["kind"]) => drawn(end(kind, 0.1)).filter(([name]) => name === "ink.lineBetween");
    expect(sparks("missile").length).toBeGreaterThan(0);
    expect(sparks("energy")).toEqual([]);
  });

  it("fades as it ages", () => {
    const strongest = (shown: ShotEnd) =>
      Math.max(...drawn(shown).flatMap(([name, , alpha]) => (name === "ink.fillStyle" ? [alpha as number] : [])));
    for (const kind of ["energy", "missile"] as const) {
      expect(strongest(end(kind, 0.4))).toBeLessThan(strongest(end(kind, 0.05)) / 2);
    }
  });
});
