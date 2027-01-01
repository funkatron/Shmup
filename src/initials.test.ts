import { describe, expect, it } from "vitest";
import { initialsSet, presetScores } from "./high-score";
import {
  entryPicture,
  entryTap,
  InitialsScreens,
  letterSlots,
  listSeconds,
  startEntry,
  stepEntry,
  typeLetter,
  type InitialsEntry,
} from "./initials";
import { expectApart, expectDrawable } from "./line-art.test-help";
import { menuRepeat, newMenuInput, noPress, stepMenuInput, type MenuPress } from "./menu";
import type { MenuInput } from "./menu-reader";
import { artColor } from "./title-art";

const press = (...buttons: (keyof MenuPress)[]): MenuPress => ({
  ...noPress,
  ...Object.fromEntries(buttons.map((button) => [button, true])),
});
const given = (initials: string, slot: 0 | 1 | 2 = 0): InitialsEntry => ({ ...startEntry(initials), slot });
const read = ({ letters }: InitialsEntry) => letters.join("");

describe("the initials offered first", () => {
  it.each([
    ["EDF", "EDF"],
    ["A 1", "A 1"],
    ["ed", "AAA"],
    ["edf", "AAA"],
    ["EDFX", "AAA"],
    ["", "AAA"],
    [null, "AAA"],
  ])("are, with %j saved, %j", (saved, offered) => {
    expect(startEntry(saved)).toEqual({ letters: [...offered], slot: 0, done: false });
  });
});

describe("the initials by buttons", () => {
  it("step up from A to B, and down from A round to the last one and back", () => {
    expect(read(stepEntry(given("AAA"), press("up")))).toBe("BAA");
    const down = stepEntry(given("AAA"), press("down"));
    expect(read(down)).toBe(`${initialsSet.at(-1)}AA`);
    expect(read(stepEntry(down, press("up")))).toBe("AAA");
  });

  it("go on stepping while a direction is held", () => {
    const input = newMenuInput();
    stepMenuInput(input, noPress, 0.01);
    let entry = given("AAA");
    const hold = (seconds: number) => {
      entry = stepEntry(entry, stepMenuInput(input, press("up"), seconds));
    };
    hold(0.01);
    expect(read(entry)).toBe("BAA");
    hold(menuRepeat.first);
    hold(menuRepeat.every);
    expect(read(entry)).toBe("DAA");
  });

  it("finish at the third confirm, and change only the letter in hand", () => {
    let entry = stepEntry(given("AAA"), press("confirm"));
    entry = stepEntry(entry, press("up"));
    entry = stepEntry(entry, press("confirm"));
    expect(entry).toEqual({ letters: ["A", "B", "A"], slot: 2, done: false });
    expect(stepEntry(entry, press("confirm"))).toEqual({ letters: ["A", "B", "A"], slot: 2, done: true });
  });

  it("go back a letter by either button, and no further than the first", () => {
    for (const back of ["back", "left"] as const) {
      expect(stepEntry(given("EDF", 2), press(back))).toEqual(given("EDF", 1));
      expect(stepEntry(given("EDF", 0), press(back))).toEqual(given("EDF", 0));
    }
  });

  it("go right, but do not finish by it", () => {
    expect(stepEntry(given("EDF", 0), press("right"))).toEqual(given("EDF", 1));
    expect(stepEntry(given("EDF", 2), press("right"))).toEqual(given("EDF", 2));
  });

  it("keep to the letter in hand on a diagonal", () => {
    expect(stepEntry(given("AAA", 1), press("up", "right"))).toEqual({ ...given("ABA", 1) });
  });
});

describe("the initials by typing", () => {
  it("take a letter in either case, a figure, a mark and a blank, and move on", () => {
    expect(typeLetter(given("AAA"), "e")).toEqual({ letters: ["E", "A", "A"], slot: 1, done: false });
    expect(read(typeLetter(given("AAA"), "E"))).toBe("EAA");
    expect(read(typeLetter(given("AAA"), "7"))).toBe("7AA");
    expect(read(typeLetter(given("AAA"), "."))).toBe(".AA");
    expect(read(typeLetter(given("AAA"), " "))).toBe(" AA");
  });

  it.each(["é", "Shift", "Enter", "", "AB", "ß", "_"])("take nothing for %j", (key) => {
    expect(typeLetter(given("EDF", 1), key)).toEqual(given("EDF", 1));
  });

  it("stay on the third letter, and do not finish by it", () => {
    expect(typeLetter(given("EDA", 2), "f")).toEqual(given("EDF", 2));
  });
});

describe("the initials by taps", () => {
  const { xs, up, letter, down } = letterSlots;
  const middle = (area: { y: number; height: number }) => area.y + area.height / 2;

  it("step a letter from above and below it, and pick it from the letter itself", () => {
    xs.forEach((x, slot) => {
      expect(entryTap({ x, y: middle(up) })).toEqual({ slot, step: 1 });
      expect(entryTap({ x, y: middle(letter) })).toEqual({ slot, step: 0 });
      expect(entryTap({ x, y: middle(down) })).toEqual({ slot, step: -1 });
    });
  });

  it("give areas 60 by 44 to the steps, and finish on OK", () => {
    expect(entryTap({ x: xs[0] - 29, y: up.y + 1 })).toEqual({ slot: 0, step: 1 });
    expect(entryTap({ x: xs[0] + 31, y: up.y + 1 })).toEqual({ slot: 1, step: 1 });
    expect(up.height).toBeGreaterThanOrEqual(44);
    expect(down.height).toBeGreaterThanOrEqual(44);
    const ok = entryPicture(given("AAA"), 1, 0, 0).texts.find(({ text }) => text === "OK")!;
    expect(entryTap({ x: ok.x, y: ok.y })).toBe("ok");
  });

  it("do nothing beside, above or below them", () => {
    expect(entryTap({ x: xs[0] - 31, y: middle(letter) })).toBeUndefined();
    expect(entryTap({ x: xs[2] + 31, y: middle(letter) })).toBeUndefined();
    expect(entryTap({ x: xs[1], y: up.y - 1 })).toBeUndefined();
    expect(entryTap({ x: xs[1], y: down.y + down.height + 1 })).toBeUndefined();
  });
});

describe("the picture of the initials", () => {
  it("can draw every character that can be given, clear of the other words", () => {
    for (const char of initialsSet) {
      const { texts } = entryPicture(given(char.repeat(3)), 9999999, 9, 0);
      expectDrawable(texts);
      expectApart(texts);
    }
  });

  it("shows the place counted from 1, the score and the letters", () => {
    const shown = entryPicture(given("EDF"), 1400, 3, 0).texts.map(({ text }) => text);
    expect(shown).toEqual(expect.arrayContaining(["4", "001400", "E", "D", "F", "OK"]));
  });

  it("marks the letter in hand in white", () => {
    const { texts } = entryPicture(given("EDF", 1), 1400, 3, 0);
    const colors = ["E", "D", "F"].map((letter) => texts.find(({ text }) => text === letter)?.color);
    expect(colors).toEqual([artColor.cyan, artColor.white, artColor.cyan]);
  });
});

describe("the screens after a flight that ranked", () => {
  const nothing: MenuInput = { press: noPress, typed: [] };
  const typed = (...keys: string[]): MenuInput => ({ ...nothing, typed: keys });
  const pressed = (...buttons: (keyof MenuPress)[]): MenuInput => ({ ...nothing, press: press(...buttons) });
  const open = (last: string | null = null) => new InitialsScreens(startEntry(last), 75000, 3);
  const gold = (screens: InitialsScreens) =>
    screens
      .picture(presetScores)
      .texts.filter(({ color }) => color === artColor.gold)
      .map(({ text }) => text);

  it("take typed letters before the Enter of the same frame", () => {
    const screens = open();
    expect(screens.step(typed("e", "d"), 0.1)).toBeUndefined();
    expect(screens.step({ ...typed("f"), press: press("confirm") }, 0.1)).toBe("named");
    expect(screens.initials).toBe("EDF");
  });

  it("take taps: a step on another letter, then OK", () => {
    const screens = open("EDF");
    const { xs, up } = letterSlots;
    screens.step({ ...nothing, tap: { x: xs[2], y: up.y + 1 } }, 0.1);
    const ok = screens.picture(presetScores).texts.find(({ text }) => text === "OK")!;
    expect(screens.step({ ...nothing, tap: { x: ok.x, y: ok.y } }, 0.1)).toBe("named");
    expect(screens.initials).toBe("EDG");
  });

  it("wait for the initials however long they take", () => {
    const screens = open();
    expect(screens.step(nothing, 3600)).toBeUndefined();
    expect(screens.step(pressed("confirm"), 0.1)).toBeUndefined();
  });

  it("then show the list with the flight's own row picked out, until its time is up", () => {
    const screens = open("EDF");
    for (let i = 0; i < 3; i++) screens.step(pressed("confirm"), 0.1);
    expect(gold(screens)).toEqual(["4", presetScores[3].initials, "070000"]);
    expect(screens.step(nothing, listSeconds - 0.1)).toBeUndefined();
    expect(screens.step(nothing, 0.1)).toBe("closed");
  });

  it("or until any press or tap", () => {
    for (const input of [pressed("down"), pressed("back"), { ...nothing, tap: { x: 1, y: 1 } }]) {
      const screens = open("EDF");
      for (let i = 0; i < 3; i++) screens.step(pressed("confirm"), 0.1);
      expect(screens.step(input, 0.1)).toBe("closed");
    }
  });
});
