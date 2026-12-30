import { describe, expect, it } from "vitest";
import { climbRules } from "./cruise-climb";
import { curtainLanes, curtainLaunches, gapPositions, type CurtainShape } from "./curtain-shapes";
import { routeCurtains } from "./meridian";
import { laneX, lidsOpen, siloMouth, silosInSight, siloTimes } from "./missile-silos";
import { playfieldHeight, playfieldWidth } from "./resolution";

const lanes = Array.from({ length: curtainLanes }, (_, lane) => lane);

describe("missile silos", () => {
  it("stand under their lanes in the upper part of the screen as a curtain begins", () => {
    for (const lane of lanes) {
      const { x, y } = siloMouth(lane, 0, 180);
      expect(x).toBeCloseTo(laneX(lane), 0);
      expect(y).toBeGreaterThan(climbRules.diveY);
      expect(y).toBeLessThan(playfieldHeight / 3);
    }
  });

  it("stay above mid-screen until the last missile has left, wherever the fighter is", () => {
    for (const shipX of [30, 330])
      for (const lane of lanes) {
        const { x, y } = siloMouth(lane, siloTimes.close, shipX);
        expect(y).toBeLessThan(playfieldHeight / 2);
        expect(x).toBeGreaterThan(-40);
        expect(x).toBeLessThan(playfieldWidth + 40);
      }
  });

  it("open before the beat, stay open until the last launch, then close", () => {
    expect(lidsOpen(-siloTimes.warn, true)).toBe(0);
    expect(lidsOpen(0, true)).toBe(1);
    const shapes: CurtainShape[] = ["row", "wedge", "funnel", "stagger", "diagonal", "spiral", "swoop", "braid"];
    for (const shape of shapes)
      for (let gap = 0; gap < gapPositions; gap++)
        for (const { delay } of curtainLaunches(shape, gap)) expect(lidsOpen(delay, true)).toBe(1);
    expect(lidsOpen(siloTimes.close + siloTimes.lid, true)).toBe(0);
  });

  it("stay shut when the curtain is skipped", () => {
    for (const time of [-0.5, 0, 1]) expect(lidsOpen(time, false)).toBe(0);
  });

  it("are out of sight when they come and go", () => {
    expect(siloMouth(4, -siloTimes.enter, 180).y).toBeLessThan(-10);
    expect(siloMouth(4, siloTimes.leave, 180).y).toBeGreaterThan(playfieldHeight + 10);
    const [{ time }] = routeCurtains;
    expect(silosInSight(time)).toContain(routeCurtains[0]);
    expect(silosInSight(time - siloTimes.enter - 1)).not.toContain(routeCurtains[0]);
  });
});
