// The menu over a paused flight: resume, the options, and the way to the title, which asks first (M3, piece 10).
import type { ControlsKind } from "./controls-art";
import { stepMenu, type MenuPress, type MenuRow } from "./menu";
import type { Tap } from "./menu-reader";
import { menuPicture, menuTap, screenRows, type ScreenPicture } from "./menu-screen";
import { optionsMenu, type OptionsScreen } from "./options-menu";

const strings = {
  paused: "PAUSED",
  resume: "RESUME",
  options: "OPTIONS",
  quit: "QUIT TO TITLE",
  quitHeading: "QUIT",
  no: "NO",
  yes: "YES",
  lost: "THIS FLIGHT AND ITS SCORE END HERE",
};

type ScreenId = "paused" | "quit" | OptionsScreen;
const parents: Partial<Record<ScreenId, ScreenId>> = { options: "paused", controls: "options", quit: "paused" };
const action = (id: string, label: string): MenuRow => ({ id, label, kind: "action" });
const quitRows = [action("no", strings.no), action("yes", strings.yes)];

/** What the flight does about a step: `moved` is another screen of the menu. */
export type PauseMenuStep = "resume" | "quit" | "moved" | undefined;

export class PauseMenu {
  private screen: ScreenId = "paused";
  private index = 0;
  private readonly top: readonly MenuRow[];

  /** What this flight offers besides resuming. */
  constructor(offers: { options: boolean; quit: boolean }) {
    this.top = [
      action("resume", strings.resume),
      ...(offers.options ? [action("options", strings.options)] : []),
      ...(offers.quit ? [action("quit", strings.quit)] : []),
    ];
  }

  private rows(): readonly MenuRow[] {
    if (this.screen === "paused") return this.top;
    return this.screen === "quit" ? quitRows : optionsMenu.rows(this.screen);
  }

  private layout() {
    if (this.screen === "paused" || this.screen === "quit") return screenRows(this.rows().length);
    return optionsMenu.layouts[this.screen];
  }

  /** Applies one frame's buttons, or a tap in their place. */
  step({ press, tap }: { press: MenuPress; tap?: Tap }): PauseMenuStep {
    const tapped = tap && menuTap(this.rows(), this.layout(), tap);
    const step = stepMenu(this.rows(), tapped?.index ?? this.index, tapped?.press ?? press);
    this.index = step.index;
    for (const event of step.events) {
      if (event.kind === "change") optionsMenu.change(event.id, event.step);
      if (event.kind === "back") return this.goBack();
      if (event.kind === "choose") return this.choose(event.id);
    }
    return undefined;
  }

  private choose(id: string): PauseMenuStep {
    if (id === "resume") return "resume";
    if (id === "yes") return "quit";
    if (id === "options" || id === "controls" || id === "quit") {
      this.screen = id;
      this.index = 0;
      return "moved";
    }
    return this.goBack();
  }

  private goBack(): PauseMenuStep {
    const left = this.screen;
    const parent = parents[left];
    if (!parent) return "resume";
    this.screen = parent;
    this.index = this.rows().findIndex((row) => row.id === left);
    return "moved";
  }

  picture(padId: string | undefined, hand: Exclude<ControlsKind, "pad">): ScreenPicture {
    const { screen, index } = this;
    if (screen === "options" || screen === "controls") return optionsMenu.picture(screen, index, padId, hand);
    return menuPicture({
      heading: screen === "quit" ? strings.quitHeading : strings.paused,
      rows: this.rows(),
      layout: this.layout(),
      index,
      note: screen === "quit" ? strings.lost : undefined,
      soundLocked: false,
    });
  }
}
