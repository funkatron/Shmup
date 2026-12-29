import { describe, expect, it } from "vitest";
import { drawEnemyPlume, drawFighterPlume, type PlumeInk } from "./missile-plume";

// Records the line segments drawn, with the style each was drawn in.
function recorder() {
  const lines: { width: number; color: number; alpha: number; from: number[]; to: number[] }[] = [];
  let style = { width: 0, color: 0, alpha: 0 };
  const ink: PlumeInk = {
    lineStyle: (width, color, alpha) => (style = { width, color, alpha }),
    lineBetween: (x1, y1, x2, y2) => lines.push({ ...style, from: [x1, y1], to: [x2, y2] }),
  };
  return { ink, lines };
}
const length = (line: { from: number[]; to: number[] }) =>
  Math.hypot(line.to[0] - line.from[0], line.to[1] - line.from[1]);

describe("fighter missile plume", () => {
  it("streams back from the nozzle, opposite the heading, in three layers", () => {
    const { ink, lines } = recorder();
    drawFighterPlume(ink, { x: 100, y: 100, rotation: 0 }, 1, 14, 0);
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line.from).toEqual([100, 105]);
      expect(line.to[1]).toBeGreaterThan(105);
    }
    expect(length(lines[0])).toBeCloseTo(14, 9);
    expect(length(lines[2])).toBeCloseTo(14 * 0.48, 9);
  });

  it("grows longer and thicker with the motor's power", () => {
    const weak = recorder(),
      strong = recorder();
    drawFighterPlume(weak.ink, { x: 0, y: 0, rotation: 1 }, 0.25, 14, 0);
    drawFighterPlume(strong.ink, { x: 0, y: 0, rotation: 1 }, 1, 14, 0);
    expect(length(weak.lines[0])).toBeCloseTo(length(strong.lines[0]) / 4, 9);
    expect(weak.lines[0].width).toBeCloseTo(strong.lines[0].width / 2, 9);
  });

  it("flickers by up to 3 px with the clock", () => {
    const lengths = [0, 5, 10, 17].map((now) => {
      const { ink, lines } = recorder();
      drawFighterPlume(ink, { x: 0, y: 0, rotation: 0 }, 1, 14, now);
      return length(lines[0]);
    });
    for (const l of lengths) expect(Math.abs(l - 14)).toBeLessThanOrEqual(3 + 1e-9);
    expect(new Set(lengths.map((l) => l.toFixed(6))).size).toBeGreaterThan(1);
  });
});

describe("enemy missile plume", () => {
  it("starts further back and burns longer and thicker behind a larger missile", () => {
    const small = recorder(),
      large = recorder();
    drawEnemyPlume(small.ink, { x: 100, y: 200 }, 0, 118, 0, 0);
    drawEnemyPlume(large.ink, { x: 100, y: 200 }, 0, 118, 0, 0, { nozzle: 16, flame: 18, thickness: 2 });
    expect(large.lines[0].from).toEqual([100, 184]);
    expect(length(large.lines[0])).toBeCloseTo(length(small.lines[0]) + 10, 9);
    expect(large.lines[0].width).toBeCloseTo(small.lines[0].width * 2, 9);
  });

  it("draws nothing for a missile at rest", () => {
    const { ink, lines } = recorder();
    drawEnemyPlume(ink, { x: 0, y: 0 }, 0, 0, 1, 0);
    expect(lines).toEqual([]);
  });

  it("puts smoke and a flame behind the nozzle, opposite the flight", () => {
    const { ink, lines } = recorder();
    drawEnemyPlume(ink, { x: 100, y: 200 }, 0, 160, 0.3, 0);
    const smoke = lines.filter((line) => line.color === 0xff9b46);
    const flame = lines.filter((line) => line.color !== 0xff9b46);
    expect(smoke.length).toBeGreaterThan(0);
    expect(flame).toHaveLength(3);
    for (const line of [...smoke, ...flame]) {
      expect(line.from[0]).toBeCloseTo(100, 9);
      expect(Math.max(line.from[1], line.to[1])).toBeLessThanOrEqual(193 + 1e-9);
    }
    expect(flame[0].from).toEqual([100, 193]);
  });
});
