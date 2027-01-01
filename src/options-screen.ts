// The Options screen: the music's and the other sounds' levels, sound on or off, the lives a flight starts with,
// how often a lost run can be continued, and the way to the Controls screen (Edward, 2026-12-31). The values and
// their limits are src/options.ts's; sound on or off is the page's own switch, in src/impact.ts.
import { mostLivesForHighScore } from "./high-score";
import type { MenuRow } from "./menu";
import { menuPicture, screenRows, type ScreenPicture } from "./menu-screen";
import { applyOptions, optionLimits, saveOptions, stepOption, type Options } from "./options";
import type { SaveStorage } from "./save";

const strings = {
  heading: "OPTIONS",
  music: "MUSIC",
  effects: "EFFECTS",
  sound: "SOUND",
  on: "ON",
  off: "OFF",
  lives: "LIVES",
  continues: "CONTINUES",
  unlimited: "UNLIMITED",
  controls: "CONTROLS",
  back: "BACK",
  notSaved: "NOT SAVED ON THIS DEVICE",
  noHighScore: (lives: number) => `MORE THAN ${lives} LIVES SETS NO HI SCORE`,
};

export type OptionsRow = MenuRow & { id: keyof Options | "sound" | "controls" | "back" };

/** A level as the player reads it. */
const percent = (level: number) => `${level}%`;

export function optionsRows(options: Options, soundOn: boolean): readonly OptionsRow[] {
  const row = (id: keyof Options, value: string): OptionsRow => ({
    id,
    label: strings[id],
    kind: "value",
    value,
    atMin: options[id] <= optionLimits[id].min,
    atMax: options[id] >= optionLimits[id].max,
  });
  const unlimited = options.continues >= optionLimits.continues.max;
  return [
    row("music", percent(options.music)),
    row("effects", percent(options.effects)),
    {
      id: "sound",
      label: strings.sound,
      kind: "value",
      value: soundOn ? strings.on : strings.off,
      atMin: !soundOn,
      atMax: soundOn,
    },
    row("lives", String(options.lives)),
    row("continues", unlimited ? strings.unlimited : String(options.continues)),
    { id: "controls", label: strings.controls, kind: "action" },
    { id: "back", label: strings.back, kind: "action" },
  ];
}

export const isOption = (id: string): id is keyof Options => Object.hasOwn(optionLimits, id);

/** Moves one option a step, saves it and makes the game use it, even where it could not be saved. */
export function changeOption(
  storage: Pick<SaveStorage, "setItem"> | undefined,
  options: Options,
  key: keyof Options,
  step: -1 | 1,
): { options: Options; saved: boolean } {
  const changed = stepOption(options, key, step);
  applyOptions(changed);
  return { options: changed, saved: saveOptions(storage, changed) };
}

export const optionsLayout = screenRows(optionsRows({ music: 0, effects: 0, lives: 0, continues: 0 }, true).length);

export function optionsPicture(state: {
  options: Options;
  soundOn: boolean;
  index: number;
  /** Whether the last change could not be saved. */
  unsaved: boolean;
  soundLocked: boolean;
}): ScreenPicture {
  const { options, soundOn, index, unsaved, soundLocked } = state;
  return menuPicture({
    heading: strings.heading,
    rows: optionsRows(options, soundOn),
    layout: optionsLayout,
    index,
    note: options.lives > mostLivesForHighScore ? strings.noHighScore(mostLivesForHighScore) : undefined,
    alert: unsaved ? strings.notSaved : undefined,
    soundLocked,
  });
}
