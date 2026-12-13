import { describe, expect, it } from "vitest";
import { frigateDuration, frigatePosition, frigateTransition } from "./frigate-flight";

describe("frigate encounter path", () => {
  it("enters and retreats fully above the screen within the existing duration", () => {
    expect(frigatePosition(0, false).y).toBeLessThan(-15);
    expect(frigatePosition(frigateTransition, false).y).toBe(95);
    expect(frigatePosition(frigateDuration - frigateTransition, false).y).toBe(95);
    expect(frigatePosition(frigateDuration - 0.05, false).y).toBeLessThan(-15);
    expect(frigatePosition(frigateDuration, false).y).toBeLessThan(-15);
  });

  it("moves continuously during retreat, including mirrored encounters", () => {
    let previous = frigatePosition(frigateDuration - frigateTransition, false);
    for (let i = 1; i <= 120; i++) {
      const t = frigateDuration - frigateTransition + i * 0.01;
      const pos = frigatePosition(t, false);
      const mirror = frigatePosition(t, true);
      expect(pos.y).toBeLessThanOrEqual(previous.y);
      expect(Math.hypot(pos.x - previous.x, pos.y - previous.y)).toBeLessThan(3);
      expect(pos.x + mirror.x).toBeCloseTo(360);
      expect(pos.y).toBe(mirror.y);
      previous = pos;
    }
  });
});
