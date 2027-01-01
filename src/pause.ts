// Pausing (Edward, 2026-12-31): a press stops the flight and shows PAUSED, which fades after 3 s so that the
// frozen game can be seen and photographed; "Hold start for 2 seconds and a menu opens." No Phaser and no page.
import type { ControlsKind } from "./controls-art";
import { playfieldWidth } from "./resolution";
import { artColor, type ArtText } from "./title-art";

const strings = {
  paused: "PAUSED",
  menu: {
    pad: "HOLD START FOR MENU",
    keys: "HOLD P FOR MENU",
    touch: "HOLD PAUSE FOR MENU",
  } satisfies Record<ControlsKind, string>,
};

const noticeSeconds = { shown: 3, fade: 0.5 };
const menuHoldSeconds = 2;
/** Kept under any sum of frame times that should have come to exactly the hold. */
const rounding = 1e-6;

/** How strongly PAUSED shows, `seconds` after the flight stopped. */
export const pausedNotice = (seconds: number) =>
  Math.max(0, Math.min(1, (noticeSeconds.shown - seconds) / noticeSeconds.fade));

/** PAUSED, how to reach the menu with what is in `hand`, and the build, which a controller's hidden deck would show. */
export function pausedTexts(opacity: number, hand: ControlsKind, build: string): ArtText[] {
  const line = { x: playfieldWidth / 2, align: "center", opacity } as const;
  return [
    { ...line, text: strings.paused, y: 196, height: 26, color: artColor.cyan, width: 2.2, glow: 6 },
    { ...line, text: strings.menu[hand], y: 236, height: 8, color: artColor.white, width: 1 },
    { ...line, text: build, y: 256, height: 6, color: artColor.gold, width: 0.9 },
  ];
}

/**
 * The button that pauses, from whichever of the controller, the keys and the touch deck it is pressed on. It pauses
 * as it goes down. On a paused flight it resumes as it is let go, because it may be held for the menu instead.
 */
export class PauseButton {
  private held?: { by: string; seconds: number; resumes: boolean };

  /** It went down, `by` naming what holds it; true if the flight is to pause now. Only that can let it go. */
  press(by: string, paused: boolean) {
    if (this.held) return false;
    this.held = { by, seconds: 0, resumes: paused };
    return !paused;
  }

  /** It was let go; true if the flight is to resume now. */
  release(by: string) {
    if (this.held?.by !== by) return false;
    const { resumes } = this.held;
    this.held = undefined;
    return resumes;
  }

  /** Time passed; true once, when it has been held long enough for the menu. */
  step(seconds: number) {
    if (!this.held) return false;
    this.held.seconds += seconds;
    if (this.held.seconds < menuHoldSeconds - rounding) return false;
    this.held = undefined;
    return true;
  }

  /** The press is called off, as when the page is left and no release will be heard; any press, when `by` is left out. */
  cancel(by = this.held?.by) {
    if (this.held?.by === by) this.held = undefined;
  }
}

/** Whether a flight stops by itself when the page is hidden or the controller disconnects. */
export const shouldAutoPause = (flight: { paused: boolean; over: boolean; demo: boolean }) =>
  !flight.paused && !flight.over && !flight.demo;
