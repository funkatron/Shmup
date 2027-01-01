// What the player asks of a menu drawn on the playfield, read once a frame: the presses of a controller or the
// keys, and a tap. The title, its screens and the menus over a flight all read through it.
import { HeldKeys } from "./held-keys";
import { keyBelongsToPage } from "./keyboard";
import { menuHeld, menuKeys, newMenuInput, stepMenuInput, type MenuPress } from "./menu";
import type { PadInput } from "./actions";
import { playfieldHeight, playfieldWidth } from "./resolution";

const menuCodes: readonly string[] = [...menuKeys.confirm, ...menuKeys.back];

/** A point in playfield pixels. */
export type Tap = { x: number; y: number };

export class MenuReader {
  /** What was last used in place of a controller. */
  lastHand: "keys" | "touch" = window.matchMedia("(pointer: coarse)").matches ? "touch" : "keys";
  private keys = new HeldKeys();
  private input = newMenuInput();
  /** Where a finger or the mouse went down since the last frame. */
  private tap?: Tap;

  /** Follows the keys and taps until `signal` aborts. While no menu is `up`, every one is left to the game. */
  listen(canvas: HTMLCanvasElement, signal: AbortSignal, up: () => boolean = () => true) {
    this.keys.clear();
    window.addEventListener(
      "keydown",
      (event) => {
        if (!up() || event.ctrlKey || event.metaKey || event.altKey) return;
        // The same rule as in a flight: a focused page button keeps Space and Enter, and an open dialog every key.
        const focused = event.target instanceof HTMLElement ? event.target : undefined;
        const dialogOpen = Boolean(document.querySelector("dialog[open]"));
        if (keyBelongsToPage(focused?.tagName, Boolean(focused?.isContentEditable), event.code, dialogOpen)) return;
        // Space would otherwise scroll the page.
        if (menuCodes.includes(event.code)) event.preventDefault();
        // A key held since the last screen goes on repeating, and must not choose here.
        if (!event.repeat) this.keys.down(event.code);
        this.lastHand = "keys";
      },
      { signal },
    );
    window.addEventListener("keyup", (event) => this.keys.up(event.code), { signal });
    window.addEventListener("blur", () => this.keys.clear(), { signal });
    canvas.addEventListener(
      "pointerdown",
      ({ clientX, clientY, button, pointerType }) => {
        // A finger or the main mouse button.
        if (!up() || button !== 0) return;
        this.lastHand = pointerType === "mouse" ? "keys" : "touch";
        const box = canvas.getBoundingClientRect();
        this.tap = {
          x: ((clientX - box.left) / box.width) * playfieldWidth,
          y: ((clientY - box.top) / box.height) * playfieldHeight,
        };
      },
      { signal },
    );
  }

  /** Call as a menu opens: the press that opened it chooses nothing in it. */
  open() {
    this.input = newMenuInput();
    this.tap = undefined;
  }

  /** This frame's presses, and a tap since the last frame. */
  read(pad: PadInput | null | undefined, seconds: number): { press: MenuPress; tap?: Tap } {
    const press = stepMenuInput(this.input, menuHeld(pad, this.keys.codes()), seconds);
    this.keys.endFrame();
    const { tap } = this;
    this.tap = undefined;
    return { press, tap };
  }
}
