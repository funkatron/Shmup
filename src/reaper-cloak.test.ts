import { describe, expect, it } from "vitest";
import { cloakHalfWidth, cloakRipple, drawCloak } from "./reaper-cloak";

type Call = [string, ...number[]];
/** An ink that records the opacity of every fill and line, and the points it draws. */
function recorder() {
  const alphas: number[] = [];
  const points: { x: number; y: number }[] = [];
  const calls: Call[] = [];
  const ink = {
    fillStyle: (_: number, alpha: number) => (alphas.push(alpha), ink),
    lineStyle: (_w: number, _c: number, alpha: number) => (alphas.push(alpha), ink),
    fillPoints: (at: { x: number; y: number }[]) => (points.push(...at), ink),
    lineBetween: (...at: number[]) => (calls.push(["line", ...at]), ink),
  };
  return { ink: ink as never, alphas, points, calls };
}

describe("a Reaper's cloak", () => {
  it("has the folded hull's outline: widest at the wings, a point at the nose, nothing beyond", () => {
    expect(cloakHalfWidth(-37)).toBe(34);
    expect(cloakHalfWidth(43)).toBe(0);
    expect(cloakHalfWidth(60)).toBe(0);
    expect(cloakHalfWidth(-60)).toBe(0);
  });

  it("ripples, with neighbouring layers moving against each other", () => {
    const moves = (layer: number) => cloakRipple(0, 0.05, layer) - cloakRipple(0, 0, layer);
    expect(cloakRipple(0, 0.3, 0)).not.toBeCloseTo(cloakRipple(0, 0, 0));
    expect(moves(0)).not.toBeCloseTo(moves(1), 1);
  });

  it("is faint, plainer when turned up, never more than solid, and stays by the hull", () => {
    const usual = recorder();
    const plain = recorder();
    drawCloak(usual.ink, 180, 100, 80, 1, 1);
    drawCloak(plain.ink, 180, 100, 80, 1, 9);
    expect(Math.max(...usual.alphas)).toBeLessThan(0.5);
    expect(Math.max(...plain.alphas)).toBe(1);
    for (const { x, y } of usual.points) {
      expect(Math.abs(x - 180)).toBeLessThan(34);
      expect(Math.abs(y - 100)).toBeLessThan(40);
    }
  });

  it("draws nothing once the cloak has fallen", () => {
    const { ink, alphas } = recorder();
    drawCloak(ink, 180, 100, 80, 1, 0);
    expect(alphas).toEqual([]);
  });
});
