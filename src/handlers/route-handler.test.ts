import { describe, expect, it } from "vitest";
import type { FlightContext } from "../flight-context";
import { CurtainGates, missileSpeedScale } from "./route-handler";
import { cruiseBody, cruiseGone } from "../cruise-missile";
import type { CurtainShape } from "../curtain-shapes";
import { recordingContext } from "./test-context";

const frame = (waveTime: number, lastWaveTime: number, overrides = {}) => ({
  gate: 0,
  beats: [2],
  shapes: ["row"] as CurtainShape[],
  waveTime,
  lastWaveTime,
  wardenOnScreen: false,
  ...overrides,
});

/** Steps `gates` by one frame of a fiftieth of a second. */
const step = (gates: CurtainGates, now: ReturnType<typeof frame>, context: FlightContext) =>
  gates.step(0.02, now, context);

const launches = (calls: unknown[][]) => calls.filter((c) => c[0] === "cruiseMissile");

describe("curtain gates", () => {
  it("does nothing in a section without curtains", () => {
    const gates = new CurtainGates();
    const { context, calls } = recordingContext();
    step(gates, frame(2, 1.9, { gate: -1 }), context);
    expect(calls).toEqual([]);
  });

  it("pauses while the patrol Warden is on screen: no warning, and a curtain due then is skipped", () => {
    const gates = new CurtainGates();
    const { context, calls } = recordingContext();
    step(gates, frame(1.5, 1.4, { wardenOnScreen: true }), context);
    step(gates, frame(2, 1.98, { wardenOnScreen: true }), context);
    step(gates, frame(2.02, 2, { wardenOnScreen: false }), context);
    expect(launches(calls)).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("warns with a chevron over each closed lane before the beat", () => {
    const gates = new CurtainGates();
    const { context, calls } = recordingContext();
    step(gates, frame(1.5, 1.4), context);
    expect(calls.filter((c) => c[0] === "ink.lineBetween")).toHaveLength(7 * 2);
    expect(launches(calls)).toEqual([]);
  });

  it("stays quiet well before the beat", () => {
    const gates = new CurtainGates();
    const { context, calls } = recordingContext();
    step(gates, frame(0.5, 0.4), context);
    expect(calls).toEqual([]);
  });

  it("launches one cruise missile straight down each closed lane, with one sound, as the beat passes", () => {
    const gates = new CurtainGates();
    const { context, calls } = recordingContext();
    step(gates, frame(2, 1.98), context);
    expect(calls[0]).toEqual(["playIncoming"]);
    const fired = launches(calls);
    expect(fired.map((c) => c[1])).toEqual([100, 140, 180, 220, 260, 300, 340]);
    const [y, vx, vy] = fired[0].slice(2) as number[];
    expect([vx, vy]).toEqual([0, 168 * missileSpeedScale]);
    // Out of sight above the screen, and not so far that it counts as gone.
    expect(y + cruiseBody.halfHeight).toBeLessThanOrEqual(0);
    expect(cruiseGone(100, y)).toBe(false);
    calls.length = 0;
    step(gates, frame(2.02, 2), context);
    expect(launches(calls)).toEqual([]);
  });

  it("moves the gap one lane along with each beat, wrapping around", () => {
    const gates = new CurtainGates();
    const { context, calls } = recordingContext();
    step(gates, frame(5, 4.9, { gate: 7, beats: [2, 5], shapes: ["row", "row"] }), context);
    const open = [20, 60, 100, 140, 180, 220, 260, 300, 340].filter((x) => !launches(calls).some((c) => c[1] === x));
    expect(open).toEqual([20, 60]);
  });

  /** Flies the seconds after a beat at 2 s, with `later` on the frames after it, and lists each launch as [time, x]. */
  function flown(shape: CurtainShape, seconds: number, later = {}, mirrored = false) {
    const gates = new CurtainGates();
    const recorded = recordingContext();
    const context = { ...recorded.context, mirrored };
    const fired: [number, number][] = [];
    for (let i = 0; i <= Math.round(seconds / 0.02); i++) {
      recorded.calls.length = 0;
      const now = 2 + i * 0.02;
      step(gates, frame(now, now - 0.02, { gate: 3, shapes: [shape], ...(i ? later : {}) }), context);
      for (const call of launches(recorded.calls)) fired.push([now - 2, call[1] as number]);
    }
    return { gates, context, calls: recorded.calls, fired };
  }

  it("launches each missile of a shape once, when its delay has passed", () => {
    const { fired } = flown("wedge", 2);
    expect(fired.map(([, x]) => x)).toEqual([100, 220, 60, 260, 20, 300, 340]);
    [0.18, 0.18, 0.36, 0.36, 0.54, 0.54, 0.72].forEach((delay, index) => {
      expect(Math.abs(fired[index][0] - delay)).toBeLessThan(0.021);
    });
  });

  it("sweeps a diagonal from the other side on a mirrored pass", () => {
    expect(flown("diagonal", 2).fired.map(([, x]) => x)).toEqual([20, 60, 100, 220, 260, 300, 340]);
    expect(flown("diagonal", 2, {}, true).fired.map(([, x]) => x)).toEqual([340, 300, 260, 220, 100, 60, 20]);
  });

  it("hands a spiral's sway to its missiles", () => {
    const gates = new CurtainGates();
    const { context, calls } = recordingContext();
    step(gates, frame(2, 1.98, { gate: 3, shapes: ["spiral"] }), context);
    expect(launches(calls)[0][5]).toMatchObject({ reach: 20 });
  });

  it("finishes a curtain once begun, though a Warden arrives or the section has no more", () => {
    expect(flown("wedge", 2, { wardenOnScreen: true }).fired).toHaveLength(7);
    expect(flown("wedge", 2, { gate: -1, beats: [], shapes: [] }).fired).toHaveLength(7);
  });

  it("drops what was still waiting when it is reset", () => {
    const { gates, context, calls, fired } = flown("wedge", 0.2);
    expect(fired).toHaveLength(2);
    gates.reset();
    calls.length = 0;
    gates.step(2, frame(6, 5.98), context);
    expect(launches(calls)).toEqual([]);
  });
});
