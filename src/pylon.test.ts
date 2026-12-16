import { describe, expect, it } from "vitest";
import { pylonArc, pylonPulse, pylonRules } from "./pylon";

describe("the pylon's arc", () => {
  it("pulses between its floor and full brightness once per cycle", () => {
    expect(pylonPulse(0, false)).toBeCloseTo(pylonRules.pulseFloor);
    expect(pylonPulse(pylonRules.pulseSeconds / 2, false)).toBeCloseTo(1);
    expect(pylonPulse(pylonRules.pulseSeconds, false)).toBeCloseTo(pylonRules.pulseFloor);
    for (let time = 0; time < 3; time += 0.07) {
      const level = pylonPulse(time, false);
      expect(level).toBeGreaterThanOrEqual(pylonRules.pulseFloor - 1e-9);
      expect(level).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it("holds steady at full brightness for reduced motion", () => {
    for (const time of [0, 0.25, 0.5, 7.3]) expect(pylonPulse(time, true)).toBe(1);
  });

  it("runs from one emitter to the other and stays within its swing", () => {
    for (const [left, right] of [
      [0, 170],
      [137, 223],
    ]) {
      const arc = pylonArc(left, right, 100, 4);
      expect(arc[0]).toEqual({ x: left, y: 100 });
      expect(arc.at(-1)).toEqual({ x: right, y: 100 });
      for (const point of arc) expect(Math.abs(point.y - 100)).toBeLessThanOrEqual(4);
      expect(arc.some((point) => point.y < 100) && arc.some((point) => point.y > 100)).toBe(true);
    }
  });

  it("keeps the outer arcs inside the 32 px deep footprint", () => {
    const half = 32 / 2;
    expect(half - pylonRules.arcMargin).toBeGreaterThan(0);
    expect(pylonRules.arcMargin).toBeGreaterThanOrEqual(0);
    expect(pylonRules.arcSwing).toBeLessThanOrEqual(half - pylonRules.arcMargin);
  });
});
