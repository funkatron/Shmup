import { describe, expect, it } from "vitest";
import { climbRules } from "../cruise-climb";
import type { CruiseCourse } from "../cruise-missile";
import type { CurtainShape } from "../curtain-shapes";
import type { RouteCurtain } from "../meridian";
import { laneX, siloMouth, siloTimes } from "../missile-silos";
import { CurtainGates, curtainSpeed } from "./route-handler";
import { recordingContext } from "./test-context";

const frame = 0.02;
/** The curtain under test: its beat is at 100 s, with its gap at lanes 3 and 4. */
const beat = 100;
const curtain = (shape: CurtainShape): RouteCurtain => ({ time: beat, shape, gap: 3 });

type Launch = { at: number; x: number; y: number; vx: number; vy: number; course: CruiseCourse };

/** Flies gates holding one curtain from `from` to `to` seconds about its beat, listing each launch. */
function fly(
  shape: CurtainShape,
  from: number,
  to: number,
  { warden, mirrored = false }: { warden?: (at: number) => boolean; mirrored?: boolean } = {},
) {
  const only = curtain(shape);
  const gates = new CurtainGates([only]);
  const recorded = recordingContext();
  const context = { ...recorded.context, mirrored };
  const launches: Launch[] = [];
  const run = (start: number, end: number) => {
    for (let i = 1; i <= Math.round((end - start) / frame); i++) {
      const at = start + i * frame;
      recorded.calls.length = 0;
      const elapsed = beat + at;
      gates.step(frame, { elapsed, previousElapsed: elapsed - frame, wardenOnScreen: warden?.(at) ?? false }, context);
      for (const [name, x, y, vx, vy, course] of recorded.calls)
        if (name === "cruiseMissile") launches.push({ at, x, y, vx, vy, course } as Launch);
    }
  };
  run(from, to);
  return { gates, only, launches, run };
}

describe("curtain gates", () => {
  it("open their silos before the beat, and launch nothing until it", () => {
    const { gates, only, launches, run } = fly("row", -2, -siloTimes.warn - 0.1);
    expect(gates.battery(only).launching).toBe(false);
    run(-siloTimes.warn - 0.1, -0.1);
    expect(gates.battery(only).launching).toBe(true);
    expect(launches).toEqual([]);
  });

  it("launch one missile up from the silo of each closed lane, to dive down it", () => {
    const { launches } = fly("row", -2, 2);
    expect(launches.map(({ x }) => x)).toEqual([0, 1, 2, 5, 6, 7, 8].map(laneX));
    for (const { y, vx, vy } of launches) expect([y, vx, vy]).toEqual([climbRules.diveY, 0, curtainSpeed]);
    const { at, course } = launches[0];
    const mouth = siloMouth(0, at, 180);
    expect(course.silo!.x).toBeCloseTo(mouth.x);
    expect(course.silo!.y).toBeCloseTo(mouth.y);
  });

  it("launch each missile of a shape once, when its delay has passed", () => {
    const { launches } = fly("wedge", -2, 3);
    expect(launches.map(({ x }) => x)).toEqual([2, 5, 1, 6, 0, 7, 8].map(laneX));
    [0.18, 0.18, 0.36, 0.36, 0.54, 0.54, 0.72].forEach((delay, i) => {
      expect(Math.abs(launches[i].at - delay)).toBeLessThan(2 * frame);
    });
  });

  it("sweep a diagonal from the other side on a mirrored pass", () => {
    const lanes = [0, 1, 2, 5, 6, 7, 8].map(laneX);
    expect(fly("diagonal", -2, 3).launches.map(({ x }) => x)).toEqual(lanes);
    expect(fly("diagonal", -2, 3, { mirrored: true }).launches.map(({ x }) => x)).toEqual([...lanes].reverse());
  });

  it("hand a spiral's sway to its missiles", () => {
    for (const { course } of fly("spiral", -2, 3).launches) expect(course.sway!.reach).toBeGreaterThan(0);
  });

  it("keep their silos shut for a curtain due while a patrol Warden is on screen, and do not save it up", () => {
    const { gates, only, launches } = fly("row", -2, 3, { warden: (at) => at < -0.2 });
    expect(launches).toEqual([]);
    expect(gates.battery(only).launching).toBe(false);
  });

  it("launch a curtain whole once its silos have opened, though a Warden arrives", () => {
    expect(fly("wedge", -2, 3, { warden: (at) => at > -0.2 }).launches).toHaveLength(7);
  });

  it("drop what was still waiting when cancelled, and shut every silo on a new flight", () => {
    const { gates, only, launches, run } = fly("wedge", -2, 0.25);
    expect(launches).toHaveLength(2);
    expect(gates.battery(only).launched.size).toBe(2);
    gates.cancel();
    run(0.25, 3);
    expect(launches).toHaveLength(2);
    expect(gates.battery(only).launching).toBe(true);
    gates.reset();
    expect(gates.battery(only).launching).toBe(false);
  });
});
