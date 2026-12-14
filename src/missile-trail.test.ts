import { describe, expect, it } from "vitest";
import { enemyTrailSeconds, straightTrail } from "./missile-trail";

const length = (trail: ReturnType<typeof straightTrail>) => {
  const tail = trail.at(-1)!;
  return Math.hypot(tail.toX - trail[0].fromX, tail.toY - trail[0].fromY);
};

describe("enemy missile trail", () => {
  it("is shorter than the fighter's 1.2-second trail", () => {
    expect(enemyTrailSeconds).toBeLessThan(1.2);
  });

  it("has no trail at launch", () => {
    expect(straightTrail(100, 100, 0, 120, 0)).toEqual([]);
    expect(straightTrail(100, 100, 0, 120, -1)).toEqual([]);
  });

  it("starts at the missile and runs back along its flight", () => {
    const trail = straightTrail(100, 200, 0, 120, 5);
    expect(trail[0].fromX).toBeCloseTo(100);
    expect(trail[0].fromY).toBeCloseTo(200);
    expect(trail.at(-1)!.toY).toBeCloseTo(200 - 120 * enemyTrailSeconds);
    expect(length(trail)).toBeCloseTo(120 * enemyTrailSeconds);
  });

  it("never reaches behind the launch point", () => {
    expect(length(straightTrail(50, 50, 90, 90, 0.1))).toBeCloseTo(Math.hypot(90, 90) * 0.1);
  });

  it("fades toward the far end", () => {
    const alphas = straightTrail(0, 0, 100, 0, 5).map((segment) => segment.alpha);
    for (let i = 1; i < alphas.length; i++) expect(alphas[i]).toBeLessThan(alphas[i - 1]);
    expect(alphas[0]).toBeGreaterThan(0);
  });
});
