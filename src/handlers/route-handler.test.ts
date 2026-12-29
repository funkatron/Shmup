import { describe, expect, it } from "vitest";
import { missileSpeedScale, stepCurtainGates } from "./route-handler";
import { recordingContext } from "./test-context";

const frame = (waveTime: number, lastWaveTime: number, overrides = {}) => ({
  gate: 0,
  beats: [2],
  waveTime,
  lastWaveTime,
  wardenOnScreen: false,
  ...overrides,
});

const launches = (calls: unknown[][]) => calls.filter((c) => c[0] === "cruiseMissile");

describe("curtain gates", () => {
  it("does nothing in a section without curtains", () => {
    const { context, calls } = recordingContext();
    stepCurtainGates(frame(2, 1.9, { gate: -1 }), context);
    expect(calls).toEqual([]);
  });

  it("pauses while the patrol Warden is on screen: no warning, and a curtain due then is skipped", () => {
    const { context, calls } = recordingContext();
    stepCurtainGates(frame(1.5, 1.4, { wardenOnScreen: true }), context);
    stepCurtainGates(frame(2, 1.98, { wardenOnScreen: true }), context);
    stepCurtainGates(frame(2.02, 2, { wardenOnScreen: false }), context);
    expect(launches(calls)).toEqual([]);
    expect(calls).toEqual([]);
  });

  it("warns with a chevron over each closed lane before the beat", () => {
    const { context, calls } = recordingContext();
    stepCurtainGates(frame(1.5, 1.4), context);
    expect(calls.filter((c) => c[0] === "ink.lineBetween")).toHaveLength(7 * 2);
    expect(launches(calls)).toEqual([]);
  });

  it("stays quiet well before the beat", () => {
    const { context, calls } = recordingContext();
    stepCurtainGates(frame(0.5, 0.4), context);
    expect(calls).toEqual([]);
  });

  it("launches one cruise missile straight down each closed lane, with one sound, as the beat passes", () => {
    const { context, calls } = recordingContext();
    stepCurtainGates(frame(2, 1.98), context);
    expect(calls[0]).toEqual(["playIncoming"]);
    const fired = launches(calls);
    expect(fired.map((c) => c[1])).toEqual([100, 140, 180, 220, 260, 300, 340]);
    expect(fired[0].slice(2)).toEqual([14, 0, 168 * missileSpeedScale]);
    calls.length = 0;
    stepCurtainGates(frame(2.02, 2), context);
    expect(launches(calls)).toEqual([]);
  });

  it("moves the gap one lane along with each beat, wrapping around", () => {
    const { context, calls } = recordingContext();
    stepCurtainGates(frame(5, 4.9, { gate: 7, beats: [2, 5] }), context);
    const open = [20, 60, 100, 140, 180, 220, 260, 300, 340].filter((x) => !launches(calls).some((c) => c[1] === x));
    expect(open).toEqual([20, 60]);
  });
});
