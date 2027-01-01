import { afterEach, describe, expect, it } from "vitest";
import { expectApart, expectDrawable } from "./line-art.test-help";
import { stepMenu, noPress } from "./menu";
import { changeOption, optionsPicture, optionsRows } from "./options-screen";
import { applyOptions, defaultOptions, optionLimits, readOptions, type Options } from "./options";
import { saveKeys, type SaveStorage } from "./save";
import { soundLevels } from "./sound-levels";
import { survivalRules } from "./survival";

afterEach(() => applyOptions(defaultOptions));

const lowest: Options = { music: 0, effects: 0, lives: 1, continues: 0 };
const highest: Options = { music: 200, effects: 200, lives: 5, continues: 10 };
const shown = (options: Options, soundOn = true) =>
  Object.fromEntries(optionsRows(options, soundOn).flatMap((row) => (row.kind === "value" ? [[row.id, row]] : [])));

describe("the options' rows", () => {
  it("show each value as the player reads it", () => {
    const rows = shown(defaultOptions);
    expect(rows.music.value).toBe("100%");
    expect(rows.lives.value).toBe("3");
    expect(rows.continues.value).toBe("UNLIMITED");
    expect(shown({ ...defaultOptions, continues: 9 }).continues.value).toBe("9");
    expect(shown(defaultOptions, true).sound.value).toBe("ON");
    expect(shown(defaultOptions, false).sound.value).toBe("OFF");
  });

  it("stop at each option's own limits", () => {
    for (const key of Object.keys(optionLimits)) {
      expect(shown(lowest)[key], key).toMatchObject({ atMin: true, atMax: false });
      expect(shown(defaultOptions)[key], key).toMatchObject({ atMin: false });
      expect(shown(highest)[key], key).toMatchObject({ atMin: false, atMax: true });
    }
    expect(shown(lowest, false).sound).toMatchObject({ atMin: true, atMax: false });
    expect(shown(lowest, true).sound).toMatchObject({ atMin: false, atMax: true });
  });
});

describe("changing an option", () => {
  const press = (id: string, way: "left" | "right") => {
    const rows = optionsRows(defaultOptions, true);
    const { events } = stepMenu(
      rows,
      rows.findIndex((row) => row.id === id),
      { ...noPress, [way]: true },
    );
    return events[0];
  };

  it("saves it and uses it at once", () => {
    const items = new Map<string, string>();
    const storage: SaveStorage = {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, text) => void items.set(key, text),
      removeItem: (key) => void items.delete(key),
    };
    expect(press("effects", "left")).toEqual({ kind: "change", id: "effects", step: -1 });
    const { options, saved } = changeOption(storage, defaultOptions, "effects", -1);
    expect(saved).toBe(true);
    expect(readOptions(storage.getItem(saveKeys.options))).toEqual({ ...defaultOptions, effects: 90 });
    expect(options.effects).toBe(90);
    expect(soundLevels.effectsMaster).toBeCloseTo(0.9);
  });

  it("still uses it where nothing can be saved, and says so", () => {
    const { options, saved } = changeOption(undefined, defaultOptions, "lives", 1);
    expect(saved).toBe(false);
    expect(options.lives).toBe(4);
    expect(survivalRules.lives).toBe(4);
  });
});

describe("the options' picture", () => {
  it("fits at every value, with the note and the sound line up", () => {
    for (const options of [lowest, defaultOptions, highest])
      for (const soundOn of [true, false]) {
        const { texts } = optionsPicture({ options, soundOn, index: 0, unsaved: true, soundLocked: true });
        expectDrawable(texts);
        expectApart(texts);
      }
  });

  it("says that a flight sets no high score just when its lives are too many for one", () => {
    const says = (lives: number, unsaved = false) =>
      optionsPicture({ options: { ...defaultOptions, lives }, soundOn: true, index: 0, unsaved, soundLocked: false })
        .texts.map(({ text }) => text)
        .includes("MORE THAN 3 LIVES SETS NO HI SCORE");
    expect([1, 2, 3, 4, 5].filter((lives) => says(lives))).toEqual([4, 5]);
    // A failed save is the more urgent of the two.
    expect(says(5, true)).toBe(false);
  });

  it("says that nothing is saved only when that is so", () => {
    const lines = (unsaved: boolean) =>
      optionsPicture({ options: defaultOptions, soundOn: true, index: 0, unsaved, soundLocked: false }).texts.length;
    expect(lines(true)).toBe(lines(false) + 1);
  });
});
