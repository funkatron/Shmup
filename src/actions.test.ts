import { describe, expect, it } from "vitest";
import { actionMap, actions, freshPress, hatActions, padHolds, padLayout } from "./actions";

const lite2OnIPad = "Pro Controller Extended Gamepad";
const sn30OnIPad = "8Bitdo SN30 Pro Extended Gamepad";
const sn30OnMac = "8Bitdo SN30 Pro (Vendor: 2dc8 Product: 6101)";
const standardButtonCount = 17;

const padWith = (down: number, id?: string, buttonCount = standardButtonCount) => ({
  id,
  buttons: Array.from({ length: buttonCount }, (_, index) => ({ pressed: index === down })),
  axes: [],
});
const heldBy = (down: number, id?: string) => actions.filter((action) => padHolds(padWith(down, id), action));

/** What each button does alone, by its number; a number not listed does nothing. */
const sameInBothLayouts = {
  8: ["gear"],
  9: ["pause", "flyAgain", "menuConfirm"],
  12: ["up"],
  13: ["down"],
  14: ["left"],
  15: ["right"],
};
const byPosition: Record<number, string[]> = {
  ...sameInBothLayouts,
  0: ["cannon", "flyAgain", "menuConfirm"], // bottom
  1: ["bomb", "menuBack"], // right
  2: ["missiles"], // left
  3: ["formation"], // top
};
const byLetters: Record<number, string[]> = {
  ...sameInBothLayouts,
  1: ["cannon", "flyAgain", "menuConfirm"], // B, bottom
  0: ["bomb", "menuBack"], // A, right
  3: ["missiles"], // Y, left
  2: ["formation"], // X, top
};

/** Edward's SN30 Pro in Chrome on a Mac, as its controller test reported it. Its d-pad is a hat axis. */
const onSn30Mac: Record<number, string[]> = {
  1: ["cannon", "flyAgain", "menuConfirm"], // bottom
  0: ["bomb", "menuBack"], // right
  4: ["missiles"], // left
  3: ["formation"], // top
  10: ["gear"], // Select, not measured
  11: ["pause", "flyAgain", "menuConfirm"], // Start
};

describe("padHolds", () => {
  const numbers = Array.from({ length: standardButtonCount }, (_, index) => index);

  it.each(numbers)("gives button %i its actions on a controller numbered by position", (button) => {
    expect(heldBy(button, "Some Pad (STANDARD GAMEPAD)").sort()).toEqual((byPosition[button] ?? []).sort());
  });

  it.each(numbers)("gives button %i its actions on Edward's Lite 2, numbered by letters", (button) => {
    expect(heldBy(button, lite2OnIPad).sort()).toEqual((byLetters[button] ?? []).sort());
  });

  it.each(numbers)("gives button %i its actions on Edward's SN30 Pro on the iPad, numbered by letters", (button) => {
    expect(heldBy(button, sn30OnIPad).sort()).toEqual((byLetters[button] ?? []).sort());
  });

  it.each(numbers)("gives button %i its actions on Edward's SN30 Pro in Chrome on a Mac", (button) => {
    expect(heldBy(button, sn30OnMac).sort()).toEqual((onSn30Mac[button] ?? []).sort());
  });

  it.each([
    [-1, ["up"]],
    [-5 / 7, ["up", "right"]],
    [-3 / 7, ["right"]],
    [-1 / 7, ["down", "right"]],
    [1 / 7, ["down"]],
    [3 / 7, ["down", "left"]],
    [5 / 7, ["left"]],
    [1, ["up", "left"]],
    [9 / 7, []], // at rest
    [0, []],
  ])("reads the SN30 Pro's d-pad from its hat axis at %f", (value, held) => {
    const axes = [0, 0, 0, 0, 0, 0, 0, 0, 0, value];
    const pad = { ...padWith(-1, sn30OnMac), axes };
    expect(actions.filter((action) => padHolds(pad, action)).sort()).toEqual([...held].sort());
    // A controller numbered by position has no hat, whatever that axis reads.
    expect(actions.filter((action) => padHolds({ ...padWith(-1), axes }, action))).toEqual([]);
  });

  it("reads no direction from a hat value between two ways, or from a missing axis", () => {
    expect(hatActions(-0.86)).toEqual([]);
    expect(hatActions(undefined)).toEqual([]);
    expect(hatActions(-0.99)).toEqual(["up"]);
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
    expect(padLayout(sn30OnIPad)).toBe("letters");
    expect(padLayout(sn30OnMac)).toBe("sn30Mac");
    expect(padLayout("8Bitdo SN30 Pro")).toBe("position");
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
