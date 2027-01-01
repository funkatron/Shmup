import { describe, expect, it } from "vitest";
import { keyRole } from "./keyboard";
import {
  menuHeld,
  menuRepeat,
  newMenuInput,
  noPress,
  rowAt,
  stepMenu,
  stepMenuInput,
  type MenuPress,
  type MenuRow,
} from "./menu";

const holding = (...buttons: (keyof MenuPress)[]): MenuPress => ({
  ...noPress,
  ...Object.fromEntries(buttons.map((button) => [button, true])),
});
const frame = 1 / 60;
const rows: MenuRow[] = [
  { id: "start", label: "START", kind: "action" },
  { id: "music", label: "MUSIC", kind: "value", value: "100%", atMin: false, atMax: false },
  { id: "lives", label: "LIVES", kind: "value", value: "5", atMin: false, atMax: true },
];
const padWith = (...down: number[]) => ({
  id: "Some Pad (STANDARD GAMEPAD)",
  buttons: Array.from({ length: 17 }, (_, index) => ({ pressed: down.includes(index) })),
  axes: [0, 0],
});

describe("menuHeld", () => {
  it("reads the d-pad, the choosing buttons and the back button of a controller", () => {
    expect(menuHeld(padWith(13), new Set())).toEqual(holding("down"));
    expect(menuHeld(padWith(0), new Set())).toEqual(holding("confirm"));
    expect(menuHeld(padWith(9), new Set())).toEqual(holding("confirm"));
    expect(menuHeld(padWith(1), new Set())).toEqual(holding("back"));
  });

  it("reads the keyboard, with no controller", () => {
    expect(menuHeld(undefined, new Set(["ArrowUp"]))).toEqual(holding("up"));
    expect(menuHeld(null, new Set(["KeyD"]))).toEqual(holding("right"));
    expect(menuHeld(undefined, new Set(["Enter"]))).toEqual(holding("confirm"));
    expect(menuHeld(undefined, new Set(["Backspace"]))).toEqual(holding("back"));
    expect(menuHeld(undefined, new Set())).toEqual(noPress);
  });

  it("leaves the flight's own keys as they were", () => {
    expect(keyRole("Space")).toBe("cannon");
    expect(keyRole("KeyZ")).toBe("cannon");
    expect(keyRole("Escape")).toBe("pause");
  });
});

describe("stepMenuInput", () => {
  it("passes a fresh press once", () => {
    const input = newMenuInput();
    stepMenuInput(input, noPress, frame);
    expect(stepMenuInput(input, holding("confirm"), frame).confirm).toBe(true);
    expect(stepMenuInput(input, holding("confirm"), frame).confirm).toBe(false);
  });

  it("ignores a button held as the menu opens until it has been let go", () => {
    const input = newMenuInput();
    expect(stepMenuInput(input, holding("confirm", "down"), frame)).toEqual(noPress);
    expect(stepMenuInput(input, holding("confirm", "down"), 5)).toEqual(noPress);
    stepMenuInput(input, noPress, frame);
    expect(stepMenuInput(input, holding("confirm"), frame).confirm).toBe(true);
  });

  it("repeats a held direction after a wait, then steadily", () => {
    const input = newMenuInput();
    stepMenuInput(input, noPress, frame);
    expect(stepMenuInput(input, holding("down"), 0).down).toBe(true);
    expect(stepMenuInput(input, holding("down"), menuRepeat.first - 0.01).down).toBe(false);
    expect(stepMenuInput(input, holding("down"), 0.02).down).toBe(true);
    expect(stepMenuInput(input, holding("down"), menuRepeat.every - 0.03).down).toBe(false);
    expect(stepMenuInput(input, holding("down"), 0.03).down).toBe(true);
  });

  it("never repeats choosing or going back", () => {
    const input = newMenuInput();
    stepMenuInput(input, noPress, frame);
    stepMenuInput(input, holding("confirm", "back"), frame);
    expect(stepMenuInput(input, holding("confirm", "back"), 10)).toEqual(noPress);
  });

  it("starts the wait again when the direction changes", () => {
    const input = newMenuInput();
    stepMenuInput(input, noPress, frame);
    stepMenuInput(input, holding("down"), 0);
    stepMenuInput(input, holding("down"), menuRepeat.first - 0.01);
    expect(stepMenuInput(input, holding("up"), 0.02)).toEqual(holding("up"));
    expect(stepMenuInput(input, holding("up"), 0.02).up).toBe(false);
  });
});

describe("stepMenu", () => {
  it("moves one row at a time and stops at both ends", () => {
    expect(stepMenu(rows, 0, holding("down"))).toEqual({ index: 1, events: [{ kind: "move", index: 1 }] });
    expect(stepMenu(rows, 2, holding("down"))).toEqual({ index: 2, events: [] });
    expect(stepMenu(rows, 0, holding("up"))).toEqual({ index: 0, events: [] });
  });

  it("chooses an action row, and nothing on a value row", () => {
    expect(stepMenu(rows, 0, holding("confirm")).events).toEqual([{ kind: "choose", id: "start" }]);
    expect(stepMenu(rows, 1, holding("confirm")).events).toEqual([]);
  });

  it("changes a value row sideways, and nothing on an action row", () => {
    expect(stepMenu(rows, 1, holding("right")).events).toEqual([{ kind: "change", id: "music", step: 1 }]);
    expect(stepMenu(rows, 1, holding("left")).events).toEqual([{ kind: "change", id: "music", step: -1 }]);
    expect(stepMenu(rows, 0, holding("right")).events).toEqual([]);
  });

  it("does not push a value past its limit", () => {
    expect(stepMenu(rows, 2, holding("right")).events).toEqual([]);
    expect(stepMenu(rows, 2, holding("left")).events).toEqual([{ kind: "change", id: "lives", step: -1 }]);
  });

  it("goes back from any row", () => {
    expect(stepMenu(rows, 1, holding("back")).events).toEqual([{ kind: "back" }]);
  });

  it("does nothing with no rows", () => {
    expect(stepMenu([], 0, holding("down", "confirm"))).toEqual({ index: 0, events: [] });
  });
});

describe("rowAt", () => {
  const layout = [
    { y: 100, height: 24 },
    { y: 130, height: 24 },
  ];

  it("finds the row under a point", () => {
    expect(rowAt(layout, 100)).toBe(0);
    expect(rowAt(layout, 153.9)).toBe(1);
  });

  it("finds nothing between rows or outside them", () => {
    expect(rowAt(layout, 126)).toBeUndefined();
    expect(rowAt(layout, 99.9)).toBeUndefined();
    expect(rowAt(layout, 154)).toBeUndefined();
    expect(rowAt([], 10)).toBeUndefined();
  });
});

it("moves without changing the value when a diagonal is pressed", () => {
  const rows: MenuRow[] = [
    { id: "lives", label: "LIVES", kind: "value", value: "3", atMin: false, atMax: false },
    { id: "back", label: "BACK", kind: "action" },
  ];
  expect(stepMenu(rows, 0, { ...noPress, down: true, right: true })).toEqual({
    index: 1,
    events: [{ kind: "move", index: 1 }],
  });
});
