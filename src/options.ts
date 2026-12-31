// The player's options: how loud the music and the other sounds are, the lives a flight starts with and how
// often a lost run can be continued. They are saved in this browser and apply in normal play (Edward,
// 2026-12-31). In tune mode the Tune panel's own values are applied after these, and win.
import { saveKeys, writeSaved, type SaveStorage } from "./save";
import { soundLevels } from "./sound-levels";
import { survivalRules, unlimitedContinues } from "./survival";

/** Whole numbers: the two sound levels as percentages, and `continues` at its top for no limit. */
export type Options = { music: number; effects: number; lives: number; continues: number };

export const optionLimits: Record<keyof Options, { min: number; max: number; step: number }> = {
  music: { min: 0, max: 200, step: 10 },
  effects: { min: 0, max: 200, step: 10 },
  lives: { min: 1, max: 5, step: 1 },
  continues: { min: 0, max: unlimitedContinues, step: 1 },
};
export const defaultOptions: Readonly<Options> = { music: 100, effects: 100, lives: 3, continues: unlimitedContinues };
const optionKeys = Object.keys(optionLimits) as (keyof Options)[];

/** The nearest value on the option's steps and inside its limits. */
function settle(key: keyof Options, value: number) {
  const { min, max, step } = optionLimits[key];
  return Math.min(max, Math.max(min, Math.round(value / step) * step));
}

/** Reads saved text. A value that is missing or not a number becomes its default; unknown keys are dropped. */
export function readOptions(text: string | null): Options {
  const options = { ...defaultOptions };
  const saved = parsed(text);
  for (const key of optionKeys) {
    const value = saved[key];
    if (typeof value === "number" && Number.isFinite(value)) options[key] = settle(key, value);
  }
  return options;
}

function parsed(text: string | null): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text ?? "");
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Saves the options; reports whether they were saved. */
export const saveOptions = (storage: Pick<SaveStorage, "setItem"> | undefined, options: Options) =>
  writeSaved(storage, saveKeys.options, JSON.stringify(options));

/** The options with one of them moved a step, stopping at its limits. */
export const stepOption = (options: Options, key: keyof Options, step: -1 | 1): Options => ({
  ...options,
  [key]: settle(key, options[key] + step * optionLimits[key].step),
});

/**
 * Makes the running game use them, the lives from the next flight. A flight takes up the sound levels on its next
 * frame; a screen with no music running calls `combatAudio.levels()` itself.
 */
export function applyOptions(options: Options) {
  soundLevels.musicMaster = options.music / 100;
  soundLevels.effectsMaster = options.effects / 100;
  survivalRules.lives = options.lives;
  survivalRules.continues = options.continues >= unlimitedContinues ? Infinity : options.continues;
}
