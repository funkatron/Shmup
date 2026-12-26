import { describe, expect, it } from "vitest";
import { actionMap, actions, freshPress, padHolds, padLayout } from "./actions";

const lite2OnIPad = "Pro Controller Extended Gamepad";
const standardButtonCount = 17;

const padWith = (down: number, id?: string, buttonCount = standardButtonCount) => ({
  id,
  buttons: Array.from({ length: buttonCount }, (_, index) => ({ pressed: index === down })),
  axes: [],
});
const heldBy = (down: number, id?: string) => actions.filter((action) => padHolds(padWith(down, id), action));

/** What each button does alone, by its number; a number not listed does nothing. */
const sameInBothLayouts = { 9: ["pause", "flyAgain"], 12: ["up"], 13: ["down"], 14: ["left"], 15: ["right"] };
const byPosition: Record<number, string[]> = {
  ...sameInBothLayouts,
  0: ["cannon", "flyAgain"], // bottom
  1: ["slow", "gear"], // right
  2: ["missiles"], // left
  3: ["formation"], // top
};
const byLetters: Record<number, string[]> = {
  ...sameInBothLayouts,
  1: ["cannon", "flyAgain"], // B, bottom
  0: ["slow", "gear"], // A, right
  3: ["missiles"], // Y, left
  2: ["formation"], // X, top
};

describe("padHolds", () => {
  const numbers = Array.from({ length: standardButtonCount }, (_, index) => index);

  it.each(numbers)("gives button %i its actions on a controller numbered by position", (button) => {
    expect(heldBy(button, "Some Pad (STANDARD GAMEPAD)").sort()).toEqual((byPosition[button] ?? []).sort());
  });

  it.each(numbers)("gives button %i its actions on Edward's Lite 2, numbered by letters", (button) => {
    expect(heldBy(button, lite2OnIPad).sort()).toEqual((byLetters[button] ?? []).sort());
  });

  it("holds nothing with no controller, or with fewer buttons than the action needs", () => {
    expect(actions.filter((action) => padHolds(null, action))).toEqual([]);
    expect(actions.filter((action) => padHolds(undefined, action))).toEqual([]);
    expect(actions.filter((action) => padHolds(padWith(-1, undefined, 2), action))).toEqual([]);
  });
});

describe("padLayout", () => {
  it("knows the Lite 2 on the iPad by its exact name and takes every other controller by position", () => {
    expect(padLayout(lite2OnIPad)).toBe("letters");
    expect(padLayout("Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)")).toBe("position");
    expect(padLayout(`${lite2OnIPad} 2`)).toBe("position");
    expect(padLayout("")).toBe("position");
    expect(padLayout(undefined)).toBe("position");
  });
});

describe("the keys", () => {
  it("never gives one key two actions", () => {
    const keys = actions.flatMap((action) => [...actionMap[action].keys]);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("freshPress", () => {
  it("is true only on the frame a button goes down", () => {
    expect(freshPress(true, false)).toBe(true);
    expect(freshPress(true, true)).toBe(false);
    expect(freshPress(false, true)).toBe(false);
    expect(freshPress(false, false)).toBe(false);
  });
});
