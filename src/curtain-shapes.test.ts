import { describe, expect, it } from "vitest";
import { cruiseContact, swayOffset } from "./cruise-missile";
import { closedLanes, curtainLaunches, gapPositions, type CurtainShape } from "./curtain-shapes";
import { districts, route } from "./meridian";

const shapes: CurtainShape[] = ["row", "wedge", "stagger", "diagonal", "spiral"];
const gaps = Array.from({ length: gapPositions }, (_, gap) => gap);
const everyCurtain = shapes.flatMap((shape) =>
  gaps.flatMap((gap) => [false, true].map((mirrored) => ({ shape, gap, mirrored }))),
);
/** Lanes are 40 px apart, and the fighter's contact area reaches 6 px either side of it. */
const laneSpacing = 40;
const fighterHalfWidth = 6;

describe("curtain shapes", () => {
  it("fill every lane but the gap's two, once each", () => {
    for (const { shape, gap, mirrored } of everyCurtain) {
      const lanes = curtainLaunches(shape, gap, mirrored).map(({ lane }) => lane);
      expect(lanes, `${shape} ${gap}`).toEqual(closedLanes(gap));
      expect(lanes).toHaveLength(7);
      expect(lanes).not.toContain(gap);
      expect(lanes).not.toContain(gap + 1);
    }
  });

  it("are all in the air within 1.5 seconds of the beat", () => {
    for (const { shape, gap, mirrored } of everyCurtain)
      for (const { delay } of curtainLaunches(shape, gap, mirrored)) {
        expect(delay).toBeGreaterThanOrEqual(0);
        expect(delay).toBeLessThanOrEqual(1.5);
      }
  });

  const delays = (shape: CurtainShape, gap: number, mirrored = false) =>
    curtainLaunches(shape, gap, mirrored).map(({ delay }) => delay);

  it("launch a row at once", () => {
    expect(delays("row", 3)).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it("lead a wedge from beside the gap, falling away to both sides", () => {
    const [far, middle, near, nearRight, , , farRight] = delays("wedge", 3);
    expect(near).toBeCloseTo(nearRight);
    expect(near).toBeLessThan(middle);
    expect(middle).toBeLessThan(far);
    expect(farRight).toBeGreaterThan(far);
  });

  it("split a stagger into two rows, every other lane in each, far enough apart to fly between", () => {
    for (const { lane, delay } of curtainLaunches("stagger", 3)) {
      if (lane % 2 === 0) expect(delay).toBe(0);
      else expect(delay).toBeGreaterThanOrEqual(0.5);
    }
  });

  it("sweep a diagonal from the left, or from the right when mirrored", () => {
    const left = delays("diagonal", 3);
    const right = delays("diagonal", 3, true);
    expect(left).toEqual([...left].sort((a, b) => a - b));
    expect(right).toEqual([...right].sort((a, b) => b - a));
  });

  it("sway a spiral without ever reaching a fighter in the middle of its gap", () => {
    for (const gap of gaps) {
      const middle = (gap + 0.5) * laneSpacing;
      for (const { lane, sway } of curtainLaunches("spiral", gap)) {
        for (let age = 0; age <= sway!.period; age += 0.01) {
          const x = lane * laneSpacing + swayOffset(sway!, age);
          expect(Math.abs(x - middle)).toBeGreaterThan(cruiseContact.halfWidth + fighterHalfWidth);
        }
      }
    }
  });
});

describe("the route's curtains", () => {
  it("name a shape for every beat", () => {
    for (const section of route) expect(section.curtainShapes).toHaveLength(section.curtainBeats.length);
  });

  it("take a district's shapes in turn, on from one pass to the next", () => {
    for (const id of ["yard", "reactor", "crown"] as const) {
      const flown = route.filter((section) => section.id === id).flatMap((section) => section.curtainShapes);
      const { curtainShapes } = districts[id];
      expect(flown.slice(0, curtainShapes.length)).toEqual(curtainShapes);
      expect(flown[curtainShapes.length]).toBe(curtainShapes[0]);
    }
  });
});
