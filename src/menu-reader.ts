// What the player asks of a menu drawn on the playfield, read once a frame: the presses of a controller or the
// keys, and a tap. The title, its screens and the menus over a flight all read through it.
import { HeldKeys } from "./held-keys";
import { keyBelongsToPage } from "./keyboard";
import { menuHeld, menuKeys, newMenuInput, stepMenuInput, type MenuPress } from "./menu";
import { actionMap, type PadInput } from "./actions";
import { playfieldHeight, playfieldWidth } from "./resolution";

const menuCodes: readonly string[] = [...menuKeys.confirm, ...menuKeys.back];
/** The keys that still work a screen that is typed on, where every other one is a letter or nothing. */
const typingCodes: readonly string[] = [
  ...[actionMap.up, actionMap.down, actionMap.left, actionMap.right].flatMap(({ keys }) => keys),
  ...menuCodes,
].filter((code) => code !== "Space" && !code.startsWith("Key"));

/** A point in playfield pixels. */
export type Tap = { x: number; y: number };
/** One frame of a menu's input. `typed` holds the characters typed since the last frame, on a screen that takes them. */
export type MenuInput = { press: MenuPress; tap?: Tap; typed: readonly string[] };

export class MenuReader {
  /** What was last used in place of a controller. */
  lastHand: "keys" | "touch" = window.matchMedia("(pointer: coarse)").matches ? "touch" : "keys";
  /** Set while the screen that is up is typed on: a letter key is then its letter, and neither moves nor chooses. */
  typing = false;
  private typed: string[] = [];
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
        // Space would otherwise scroll the page, and so would the arrows where no flight's keys keep them.
        if (menuCodes.includes(event.code) || (this.typing && typingCodes.includes(event.code))) event.preventDefault();
        // A key held since the last screen goes on repeating, and must not choose here.
        if (!event.repeat) this.keys.down(event.code);
        // A named key, such as Enter, has a longer name than one character.
        if (this.typing && !event.repeat && event.key.length === 1) this.typed.push(event.key);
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
    this.typed = [];
  }

  /** This frame's presses, and a tap and what was typed since the last frame. */
  read(pad: PadInput | null | undefined, seconds: number): MenuInput {
    const codes = this.keys.codes();
    const held = this.typing ? new Set([...codes].filter((code) => typingCodes.includes(code))) : codes;
    const press = stepMenuInput(this.input, menuHeld(pad, held), seconds);
    this.keys.endFrame();
    const { tap, typed } = this;
    this.tap = undefined;
    this.typed = [];
    return { press, tap, typed };
  }
}
