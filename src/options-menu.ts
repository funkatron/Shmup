// The Options and Controls screens as one thing to open, from the title and from a paused flight: the options now
// in use, and what a press on one of their rows does.
import { controlsLayout, controlsPicture, controlsRows, type ControlsKind } from "./controls-art";
import { combatAudio } from "./game-audio";
import type { MenuRow } from "./menu";
import type { ScreenPicture } from "./menu-screen";
import { readOptions } from "./options";
import { changeOption, isOption, optionsLayout, optionsPicture, optionsRows } from "./options-screen";
import { browserStorage, readSaved, saveKeys } from "./save";

export type OptionsScreen = "options" | "controls";

class OptionsMenu {
  /** Kept here as well as saved, since saving can fail. */
  private options = readOptions(readSaved(browserStorage(), saveKeys.options));
  private unsaved = false;
  readonly layouts = { options: optionsLayout, controls: controlsLayout };

  rows(screen: OptionsScreen): readonly MenuRow[] {
    return screen === "options" ? optionsRows(this.options, combatAudio.soundOn()) : controlsRows;
  }

  /** Steps one option, or the sound's switch. Any other row is not for here. */
  change(id: string, step: -1 | 1) {
    if (id === "sound") this.unsaved = !combatAudio.setSound(step > 0);
    if (!isOption(id)) return;
    const { options, saved } = changeOption(browserStorage(), this.options, id, step);
    this.options = options;
    this.unsaved = !saved;
    // On the title no flight is running to take the new levels up.
    combatAudio.levels();
    if (id === "effects") combatAudio.cue("pickup");
  }

  /** `padId` is the controller's name while one is connected, and `hand` what is used without one. */
  picture(
    screen: OptionsScreen,
    index: number,
    padId: string | undefined,
    hand: Exclude<ControlsKind, "pad">,
  ): ScreenPicture {
    const soundLocked = combatAudio.locked();
    if (screen === "controls") {
      const kind = padId === undefined ? hand : "pad";
      return controlsPicture({ id: padId, kind, soundLocked });
    }
    const { options, unsaved } = this;
    return optionsPicture({ options, soundOn: combatAudio.soundOn(), index, unsaved, soundLocked });
  }
}

/** The page's one set of options, which the title and every flight share. */
export const optionsMenu = new OptionsMenu();
