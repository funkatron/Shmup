import { afterEach, describe, expect, it } from "vitest";
import { applyOptions, defaultOptions, optionLimits, readOptions, saveOptions, stepOption } from "./options";
import { addPoints, newRun, winLives } from "./run-state";
import { saveKeys, type SaveStorage } from "./save";
import { applySoundValues, defaultSoundValues, soundLevels } from "./sound-levels";
import { applySurvivalValues, canContinue, defaultSurvivalValues, survivalRules, takeHit } from "./survival";

const played = { demo: false, invulnerable: false };

afterEach(() => {
  applySurvivalValues(defaultSurvivalValues());
  applySoundValues(defaultSoundValues());
});

describe("saved options", () => {
  it.each([
    ["nothing saved", null],
    ["text that is not JSON", "{music:"],
    ["JSON that is not a record", "null"],
    ["a list", "[1, 2]"],
  ])("are the game's own with %s", (_, text) => {
    expect(readOptions(text)).toEqual(defaultOptions);
  });

  it("keep each good value and replace only the bad ones", () => {
    expect(readOptions('{"music": "80", "effects": 40, "lives": 5, "continues": null}')).toEqual({
      ...defaultOptions,
      effects: 40,
      lives: 5,
    });
    expect(readOptions('{"music": 1e999}').music).toBe(defaultOptions.music);
  });

  it("hold every value to its limits and its steps", () => {
    expect(readOptions('{"music": 205, "effects": 15, "lives": 0, "continues": -3}')).toEqual({
      music: 200,
      effects: 20,
      lives: 1,
      continues: 0,
    });
  });

  it("drop what they do not know", () => {
    expect(readOptions('{"music": 50, "difficulty": 9}')).toEqual({ ...defaultOptions, music: 50 });
  });

  it("are read back as saved, and report when they could not be", () => {
    const items = new Map<string, string>();
    const storage: SaveStorage = {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, text) => void items.set(key, text),
      removeItem: (key) => void items.delete(key),
    };
    const chosen = { music: 60, effects: 120, lives: 2, continues: 4 };
    expect(saveOptions(storage, chosen)).toBe(true);
    expect(readOptions(storage.getItem(saveKeys.options))).toEqual(chosen);
    expect(saveOptions(undefined, chosen)).toBe(false);
  });
});

describe("stepping an option", () => {
  it("moves one step and stops at both limits", () => {
    expect(stepOption(defaultOptions, "music", 1).music).toBe(110);
    expect(stepOption(defaultOptions, "lives", -1).lives).toBe(2);
    for (const key of ["music", "effects", "lives", "continues"] as const) {
      const { min, max } = optionLimits[key];
      expect(stepOption({ ...defaultOptions, [key]: max }, key, 1)[key]).toBe(max);
      expect(stepOption({ ...defaultOptions, [key]: min }, key, -1)[key]).toBe(min);
    }
  });
});

describe("options in play", () => {
  it("change nothing as the game ships them", () => {
    const before = structuredClone({ survivalRules, soundLevels });
    applyOptions(defaultOptions);
    expect({ survivalRules, soundLevels }).toEqual(before);
  });

  it("set how many times a run may be continued, the top standing for no limit", () => {
    const run = { ...newRun(), continuesUsed: 9 };
    applyOptions({ ...defaultOptions, continues: 9 });
    expect(canContinue(run)).toBe(false);
    applyOptions({ ...defaultOptions, continues: 10 });
    expect(canContinue({ ...run, continuesUsed: 5000 })).toBe(true);
  });

  it("give a new run its lives, and keep one begun with more than three out of the high score for good", () => {
    applyOptions({ ...defaultOptions, lives: 4 });
    const run = newRun();
    expect(run.lives).toBe(4);
    addPoints(run, 100, played);
    expect(run.scoreCounted).toBe(false);
    takeHit(run, { reserves: 0 }, { ...played, scripted: false, lost: false });
    addPoints(run, 100, played);
    expect(run).toMatchObject({ lives: 3, scoreCounted: false });
  });

  it("still let such a run win extra lives, and count a run begun with fewer", () => {
    applyOptions({ ...defaultOptions, lives: 4 });
    const many = newRun();
    addPoints(many, survivalRules.extendAt, played);
    expect(winLives(many, played)).toBe(1);
    applyOptions({ ...defaultOptions, lives: 1 });
    expect(newRun()).toMatchObject({ lives: 1, scoreCounted: true });
  });

  it("give way to the Tune panel's values", () => {
    applyOptions({ music: 0, effects: 0, lives: 5, continues: 0 });
    applySurvivalValues(defaultSurvivalValues());
    applySoundValues(defaultSoundValues());
    expect(survivalRules).toMatchObject({ lives: 3, continues: Infinity });
    expect(soundLevels).toMatchObject({ musicMaster: 1, effectsMaster: 1 });
  });
});
