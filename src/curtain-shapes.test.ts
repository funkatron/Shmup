import { describe, expect, it } from "vitest";
import { cruiseContact, swayOffset } from "./cruise-missile";
import { closedLanes, curtainLaunches, gapPositions, type CurtainShape } from "./curtain-shapes";
import { passSeconds, route, routeCurtains, routeSeconds } from "./meridian";

const shapes: CurtainShape[] = ["row", "wedge", "funnel", "stagger", "diagonal", "spiral", "swoop", "braid"];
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

  it("close a funnel from the edges, with the missiles beside the gap last", () => {
    const wedge = delays("wedge", 3);
    const funnel = delays("funnel", 3);
    expect(Math.min(...funnel)).toBe(0);
    funnel.forEach((delay, i) => expect(delay + wedge[i]).toBeCloseTo(funnel[0] + wedge[0]));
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

  it("slide a swoop from side to side as one wall, so its gap keeps its width", () => {
    for (const mirrored of [false, true]) {
      const launches = curtainLaunches("swoop", 3, mirrored);
      expect(new Set(launches.map(({ delay }) => delay))).toEqual(new Set([0]));
      expect(new Set(launches.map(({ sway }) => JSON.stringify(sway))).size).toBe(1);
      expect(swayOffset(launches[0].sway!, 0)).toBeCloseTo(0);
    }
    const quarter = curtainLaunches("swoop", 3)[0].sway!.period / 4;
    expect(swayOffset(curtainLaunches("swoop", 3)[0].sway!, quarter)).toBeGreaterThan(laneSpacing);
    expect(swayOffset(curtainLaunches("swoop", 3, true)[0].sway!, quarter)).toBeLessThan(-laneSpacing);
  });

  it.each(["spiral", "braid"] as const)(
    "sway a %s without ever reaching a fighter in the middle of its gap",
    (shape) => {
      for (const gap of gaps) {
        const middle = (gap + 0.5) * laneSpacing;
        for (const { lane, sway } of curtainLaunches(shape, gap)) {
          for (let age = 0; age <= sway!.period; age += 0.01) {
            const x = lane * laneSpacing + swayOffset(sway!, age);
            expect(Math.abs(x - middle)).toBeGreaterThan(cruiseContact.halfWidth + fighterHalfWidth);
          }
        }
      }
    },
  );
});

describe("the route's curtains", () => {
  const passOf = (time: number) => Math.floor(time / passSeconds);
  const inDistrict = (id: string) => routeCurtains.filter(({ time }) => route[passOf(time)].id === id);

  // Edward, 2026-12-29: "I think we probably are relying on them too much."
  it("come at most twice in a pass, and in no more than half of all passes", () => {
    const passes = routeCurtains.map(({ time }) => passOf(time));
    for (const pass of passes) expect(passes.filter((other) => other === pass).length).toBeLessThanOrEqual(2);
    expect(new Set(passes).size).toBeLessThanOrEqual(route.length / 2);
  });

  it("leave one curtain's silos behind before the next one's come up the street", () => {
    routeCurtains.slice(1).forEach(({ time }, i) => expect(time - routeCurtains[i].time).toBeGreaterThanOrEqual(4));
  });

  // "I think we need to vary their formation more. I didn't see a spiral one starting from the switchyard."
  it("never repeat a shape twice running, and show a spiral in every district that has curtains", () => {
    routeCurtains.slice(1).forEach(({ shape }, i) => expect(shape).not.toBe(routeCurtains[i].shape));
    for (const id of ["yard", "reactor", "crown"]) {
      const flown = inDistrict(id).map(({ shape }) => shape);
      expect(flown).toContain("spiral");
      expect(new Set(flown).size).toBeGreaterThanOrEqual(4);
    }
    expect(new Set(routeCurtains.map(({ shape }) => shape)).size).toBe(shapes.length);
  });

  it("leave the street to a patrol Warden's hangar, and end before the retreat", () => {
    for (const { time } of routeCurtains) {
      expect(route[passOf(time)].patrol).toBe(false);
      if (route[passOf(time) - 1].patrol) expect(time % passSeconds).toBeGreaterThanOrEqual(5);
      if (route[passOf(time) + 1]?.patrol) expect(time % passSeconds).toBeLessThanOrEqual(6);
      expect(time).toBeLessThan(routeSeconds - 6);
    }
  });

  it("name a gap inside the nine lanes", () => {
    for (const { gap } of routeCurtains) expect(gaps).toContain(gap);
  });
});
