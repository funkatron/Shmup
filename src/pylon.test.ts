import { describe, expect, it } from "vitest";
import { pylonBolts, pylonPulse, pylonRules } from "./pylon";

describe("the pylon's arc", () => {
  it("pulses between its floor and full brightness once per cycle", () => {
    expect(pylonPulse(0)).toBeCloseTo(pylonRules.pulseFloor);
    expect(pylonPulse(pylonRules.pulseSeconds / 2)).toBeCloseTo(1);
    expect(pylonPulse(pylonRules.pulseSeconds)).toBeCloseTo(pylonRules.pulseFloor);
    for (let time = 0; time < 3; time += 0.07) {
      const level = pylonPulse(time);
      expect(level).toBeGreaterThanOrEqual(pylonRules.pulseFloor - 1e-9);
      expect(level).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  const at = (time: number, gate = 12.3) => pylonBolts(137, 223, 100, 16, time, gate);

  it("strikes main arcs from one emitter to the other, each with forks", () => {
    const bolts = at(1);
    const mains = bolts.filter((bolt) => !bolt.fork);
    expect(mains).toHaveLength(pylonRules.mainBolts);
    for (const main of mains) {
      expect(main.points[0]).toEqual({ x: 137, y: 100 });
      expect(main.points.at(-1)).toEqual({ x: 223, y: 100 });
      expect(main.points.some((point) => Math.abs(point.y - 100) > 2)).toBe(true);
    }
    expect(bolts.filter((bolt) => bolt.fork)).toHaveLength(pylonRules.mainBolts * pylonRules.forksPerBolt);
  });

  it("keeps every arc inside the footprint that hits the fighter", () => {
    for (let time = 0; time < 2; time += 0.05) {
      for (const bolt of at(time)) {
        for (const point of bolt.points) {
          expect(Math.abs(point.y - 100)).toBeLessThanOrEqual(16);
          expect(point.x).toBeGreaterThanOrEqual(137);
          expect(point.x).toBeLessThanOrEqual(223);
        }
      }
    }
  });

  it("holds one set of arcs for a flicker, then strikes a different set", () => {
    const flicker = pylonRules.flickerSeconds;
    expect(at(flicker * 10.2)).toEqual(at(flicker * 10.8));
    expect(at(flicker * 10.2)).not.toEqual(at(flicker * 11.2));
  });

  it("arcs differently on each gate", () => {
    expect(at(1, 12.3)).not.toEqual(at(1, 15.1));
  });
});
