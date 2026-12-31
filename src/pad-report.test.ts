import { describe, expect, it } from "vitest";
import {
  advancePass,
  disarmPass,
  gameActionNames,
  padReport,
  padReportText,
  passButtons,
  passFinished,
  passStart,
  skipStep,
  type PassState,
} from "./pad-report";

const fakePad = (down: number[], axes: number[] = [], buttonCount = 17) => ({
  id: "Fake Pad (Vendor: 2dc8 Product: 5112)",
  mapping: "standard",
  buttons: Array.from({ length: buttonCount }, (_, index) => ({ pressed: down.includes(index) })),
  axes,
});

describe("padReport", () => {
  it("lists the numbers of the buttons that are down, with the controller's id and mapping", () => {
    const report = padReport(fakePad([1, 9]));
    expect(report.pressed).toEqual([1, 9]);
    expect(report.id).toBe("Fake Pad (Vendor: 2dc8 Product: 5112)");
    expect(report.mapping).toBe("standard");
  });

  it("lists nothing with every button up", () => {
    expect(padReport(fakePad([])).pressed).toEqual([]);
  });

  it("lists nothing for a controller with no buttons or sticks", () => {
    const report = padReport(fakePad([], [], 0));
    expect(report.pressed).toEqual([]);
    expect(report.axes).toEqual([]);
  });

  it("rounds each axis to two places", () => {
    expect(padReport(fakePad([], [0.123456, -0.98765, 1])).axes).toEqual([0.12, -0.99, 1]);
  });

  it("reads a stick resting just below centre as 0, not -0", () => {
    expect(Object.is(padReport(fakePad([], [-0.001])).axes[0], 0)).toBe(true);
  });
});

describe("gameActionNames", () => {
  it("follows the layout the game uses for that controller", () => {
    // The menus' two actions (M3, 2026-12-31) share the cannon button and the bomb button.
    expect(gameActionNames("Some Pad", 0)).toEqual(["Cannon", "Fly again", "Choose in a menu"]);
    expect(gameActionNames("Some Pad", 4)).toEqual([]);
    expect(gameActionNames("Pro Controller Extended Gamepad", 1)).toEqual(["Cannon", "Fly again", "Choose in a menu"]);
    expect(gameActionNames("Some Pad", 1)).toEqual(["Super bomb", "Back in a menu"]);
    expect(gameActionNames("Some Pad", 8)).toEqual(["Change speed"]);
    expect(gameActionNames("Pro Controller Extended Gamepad", 0)).toEqual(["Super bomb", "Back in a menu"]);
  });
});

/** Feeds the pass one reading of the controller after another. */
const play = (readings: number[][], from: PassState = passStart) => readings.reduce(advancePass, from);

describe("the guided pass", () => {
  it("records the first button to go down for each step, in order", () => {
    const state = play([[], [1], [], [0]]);
    expect(state.named).toEqual({ bottom: 1, right: 0 });
    expect(state.step).toBe(2);
  });

  it("waits for every button to be up before taking the first answer", () => {
    expect(play([[4], [4]]).named).toEqual({});
  });

  it("does not take a button still held from the step before as the next answer", () => {
    const state = play([[], [1], [1], [1]]);
    expect(state.named).toEqual({ bottom: 1 });
  });

  it("takes the lowest number when two buttons go down in one reading", () => {
    expect(play([[], [2, 7]]).named).toEqual({ bottom: 2 });
  });

  it("does not record the press that wakes a controller that went away mid-pass", () => {
    const asleep = disarmPass(play([[]]));
    expect(play([[5], [5]], asleep).named).toEqual({});
    expect(play([[5], [], [1]], asleep).named).toEqual({ bottom: 1 });
  });

  it("marks a skipped step and moves on", () => {
    const state = play([[], [3]], skipStep(play([[]])));
    expect(state.named).toEqual({ bottom: null, right: 3 });
  });

  it("asks for Select last, after Start, and records its number", () => {
    const answers = [1, 0, 3, 2, 4, 5, 9, 8];
    expect(passButtons).toHaveLength(answers.length);
    const state = play(answers.flatMap((number) => [[], [number]]));
    expect(state.named).toMatchObject({ Start: 9, Select: 8 });
    expect(passFinished(state)).toBe(true);
  });

  it("finishes after the last button and then ignores the controller", () => {
    const readings = passButtons.flatMap((_, index) => [[], [index]]);
    const done = play(readings);
    expect(passFinished(done)).toBe(true);
    expect(play([[], [16]], done)).toEqual(done);
    expect(skipStep(done)).toEqual(done);
  });
});

describe("padReportText", () => {
  const pad = { id: "8BitDo Lite 2", mapping: "standard", buttons: 17, axes: 4 };

  it("gives the id, the mapping, the counts and each named button with its number", () => {
    const text = padReportText(pad, { bottom: 1, right: 0, left: 3, top: 2, L: 4, R: 5, Start: 9, Select: 8 });
    const lines = text.split("\n");
    expect(lines).toContain("id: 8BitDo Lite 2");
    expect(lines).toContain("mapping: standard");
    expect(lines).toContain("buttons: 17, axes: 4");
    expect(lines).toContain("bottom: 1");
    expect(lines).toContain("top: 2");
    expect(lines).toContain("Start: 9");
    expect(lines).toContain("Select: 8");
  });

  it("says which buttons were skipped and which were not asked yet", () => {
    const lines = padReportText(pad, { bottom: 0, right: null }).split("\n");
    expect(lines).toContain("right: skipped");
    expect(lines).toContain("left: not asked yet");
  });

  it("says so when the controller gives no mapping", () => {
    expect(padReportText({ ...pad, mapping: "" }, {}).split("\n")).toContain("mapping: (empty)");
  });
});
