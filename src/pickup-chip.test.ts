import { describe, expect, it } from "vitest";
import { drawPickupChip, type ChipInk } from "./pickup-chip";

type Point = { x: number; y: number };
function recorder() {
  const calls: { name: string; color?: number; points?: Point[]; close?: boolean; radius?: number }[] = [];
  let color = 0;
  const ink: ChipInk = {
    fillStyle: (c) => (color = c),
    lineStyle: (_, c) => (color = c),
    fillPoints: (points, close) => calls.push({ name: "fill", color, points, close }),
    strokePoints: (points, close) => calls.push({ name: "stroke", color, points, close }),
    strokeCircle: (_x, _y, radius) => calls.push({ name: "ring", color, radius }),
  };
  return { ink, calls };
}

describe("pickup chip", () => {
  it("draws a closed hexagon and ring in the weapon's colour, then an open white letter", () => {
    const { ink, calls } = recorder();
    drawPickupChip(ink, 100, 200, "chip-missile", 0);
    expect(calls.map((call) => call.name)).toEqual(["fill", "stroke", "ring", "stroke"]);
    const [fill, outline, ring, letter] = calls;
    expect(fill.points).toHaveLength(6);
    expect(outline.close).toBe(true);
    for (const call of [fill, outline, ring]) expect(call.color).toBe(0xffae57);
    expect(letter.color).toBe(0xffffff);
    expect(letter.close).toBe(false);
    expect(ring.radius).toBeCloseTo(19, 9);
  });

  it("gives each weapon its own colour and letter, and draws unknown kinds as cannon", () => {
    const draw = (kind: string) => {
      const { ink, calls } = recorder();
      drawPickupChip(ink, 0, 0, kind, 0);
      return { color: calls[0].color, letter: calls[3].points };
    };
    const kinds = ["chip-cannon", "chip-missile", "chip-double", "chip-bomb"].map(draw);
    expect(new Set(kinds.map((kind) => kind.color)).size).toBe(4);
    expect(new Set(kinds.map((kind) => JSON.stringify(kind.letter))).size).toBe(4);
    expect(draw("chip-unknown")).toEqual(kinds[0]);
    for (const inherited of ["toString", "__proto__", "constructor"]) expect(draw(inherited)).toEqual(kinds[0]);
  });

  it("pulses between 12 and 18 px around its centre", () => {
    for (const now of [0, 100, 175, 349]) {
      const { ink, calls } = recorder();
      drawPickupChip(ink, 50, 60, "chip-double", now);
      const radius = Math.hypot(calls[0].points![0].x - 50, calls[0].points![0].y - 60);
      expect(radius).toBeGreaterThanOrEqual(12 - 1e-9);
      expect(radius).toBeLessThanOrEqual(18 + 1e-9);
    }
  });
});
