// Player input from the page: the touch deck's steer pad and fire buttons, a drag on the playfield,
// and the keyboard. It records what is held; the game reads it each frame (src/main.ts) and turns it
// into a direction with `steerDirection` (src/steering.ts). The controller is read by the game itself.
import { keyRole } from "./keyboard";
import { touchDirection, type Direction } from "./steering";

/** A finger or mouse dragging on the playfield: where it went down and how far it has moved, in stick units. */
export type DragStick = { id: number; originX: number; originY: number; x: number; y: number };

/** The parts of a touch deck button the input reads and marks; an HTML element has them. */
export type DeckButton = EventTarget & {
  readonly id: string;
  readonly classList: { add(name: string): void; remove(name: string): void };
  getBoundingClientRect(): { left: number; top: number; width: number; height: number };
  setPointerCapture(pointerId: number): void;
};

/** The parts of the playfield canvas the drag reads. */
export type Playfield = EventTarget & {
  getBoundingClientRect(): { width: number };
  setPointerCapture(pointerId: number): void;
};

/** What the input asks of the game. */
export type InputHooks = {
  paused(): boolean;
  demo(): boolean;
  cleared(): boolean;
  /** True when the focused page control or an open dialog should keep this key. */
  pageOwnsKey(event: KeyboardEvent): boolean;
  /** A pause key, by its code, went down or was let go; or none will be heard let go. */
  pausePress(code: string): void;
  pauseRelease(code: string): void;
  pauseCancel(): void;
  cycleFormation(): void;
  /** Steps to the next gear, unless gears are switched off. */
  cycleGear(): void;
  /** Fires a super bomb, if one is held and can be fired now. */
  fireBomb(): void;
  /** Shows the touch deck if hidden, or hides it. */
  toggleControls(): void;
};

/** The class a held deck button shows. */
const activeClass = "active";
/** The steer pad's element id; other deck buttons fire. */
const steerId = "steer";
/** A drag reaches full deflection at the playfield's width divided by this. */
const dragReachDivisor = 10;
const releaseEvents = ["pointerup", "pointercancel", "lostpointercapture"] as const;

/**
 * Runs `act` once for each tap of a deck button. A finger counts as it lands, because the browser sends no
 * click for a second finger while the first holds the steer pad. A click with no pointer behind it is the
 * keyboard pressing the focused button.
 */
export function bindDeckTap(button: EventTarget, act: () => void, signal: AbortSignal) {
  button.addEventListener("pointerdown", (event) => (event as PointerEvent).button === 0 && act(), { signal });
  button.addEventListener("click", (event) => (event as MouseEvent).detail === 0 && act(), { signal });
}

export class PlayerInput {
  /** The steer pad's direction while a finger holds it; still otherwise. */
  readonly touch: Direction = { x: 0, y: 0 };
  drag?: DragStick;
  /** Codes of the steering, fire and slow keys held now. */
  readonly keysHeld = new Set<string>();
  /** Whether a game key has been pressed, so hints can name keys. */
  keyboardUsed = false;
  private readonly touchButtons = new Map<number, DeckButton>();

  constructor(private readonly hooks: InputHooks) {}

  /** Whether a finger holds the deck button with this id. */
  touchFiring(id: string) {
    for (const button of this.touchButtons.values()) if (button.id === id) return true;
    return false;
  }

  /** Lets go of every deck button. */
  clearTouch() {
    for (const button of this.touchButtons.values()) button.classList.remove(activeClass);
    this.touchButtons.clear();
    this.touch.x = this.touch.y = 0;
  }

  /** Steer pad and fire buttons: a finger holds one until it lifts or the browser takes the pointer. */
  bindDeckButton(button: DeckButton, signal: AbortSignal) {
    const options = { signal };
    const steer = (event: PointerEvent) => {
      if (button.id !== steerId || !this.touchButtons.has(event.pointerId)) return;
      const rect = button.getBoundingClientRect();
      const direction = touchDirection(
        event.clientX - rect.left - rect.width / 2,
        event.clientY - rect.top - rect.height / 2,
        rect.width,
      );
      this.touch.x = direction.x;
      this.touch.y = direction.y;
    };
    button.addEventListener(
      "pointerdown",
      (event) => {
        const press = event as PointerEvent;
        if (this.hooks.paused() || this.hooks.demo() || press.button !== 0 || this.touchFiring(button.id)) return;
        button.setPointerCapture(press.pointerId);
        this.touchButtons.set(press.pointerId, button);
        button.classList.add(activeClass);
        steer(press);
      },
      options,
    );
    button.addEventListener("pointermove", (event) => steer(event as PointerEvent), options);
    const release = (event: Event) => {
      if (!this.touchButtons.delete((event as PointerEvent).pointerId)) return;
      button.classList.remove(activeClass);
      if (button.id === steerId) this.touch.x = this.touch.y = 0;
    };
    for (const name of releaseEvents) button.addEventListener(name, release, options);
  }

  /** A drag anywhere on the playfield steers like a stick centred where it went down. */
  bindPlayfield(canvas: Playfield, signal: AbortSignal) {
    const options = { signal };
    canvas.addEventListener(
      "pointerdown",
      (event) => {
        const press = event as PointerEvent;
        if (this.hooks.paused() || this.drag || press.button !== 0) return;
        canvas.setPointerCapture(press.pointerId);
        this.drag = { id: press.pointerId, originX: press.clientX, originY: press.clientY, x: 0, y: 0 };
      },
      options,
    );
    canvas.addEventListener(
      "pointermove",
      (event) => {
        const move = event as PointerEvent;
        const stick = this.drag;
        if (!stick || stick.id !== move.pointerId) return;
        const radius = canvas.getBoundingClientRect().width / dragReachDivisor;
        if (radius <= 0) return;
        stick.x = (move.clientX - stick.originX) / radius;
        stick.y = (move.clientY - stick.originY) / radius;
      },
      options,
    );
    const release = (event: Event) => {
      if (this.drag?.id === (event as PointerEvent).pointerId) this.drag = undefined;
    };
    for (const name of releaseEvents) canvas.addEventListener(name, release, options);
  }

  /** Game keys, and letting go of everything when the window or page is left. */
  bindKeyboard(window: EventTarget, page: EventTarget & { readonly hidden: boolean }, signal: AbortSignal) {
    const options = { signal };
    window.addEventListener(
      "keydown",
      (event) => {
        const key = event as KeyboardEvent;
        const role = keyRole(key.code);
        if (!role || key.ctrlKey || key.metaKey || key.altKey) return;
        if (this.hooks.pageOwnsKey(key)) return;
        // Arrows and Space would otherwise scroll the page under the playfield.
        key.preventDefault();
        this.keyboardUsed = true;
        if (key.repeat) return;
        if (role === "pause") this.hooks.pausePress(key.code);
        else if (role === "controls") this.hooks.toggleControls();
        else if (role === "formation" && !this.hooks.cleared()) this.hooks.cycleFormation();
        else if (role === "gear" && !this.hooks.cleared()) this.hooks.cycleGear();
        else if (role === "bomb" && !this.hooks.paused() && !this.hooks.cleared()) this.hooks.fireBomb();
        else this.keysHeld.add(key.code);
      },
      options,
    );
    window.addEventListener(
      "keyup",
      (event) => {
        const { code } = event as KeyboardEvent;
        this.keysHeld.delete(code);
        if (keyRole(code) === "pause") this.hooks.pauseRelease(code);
      },
      options,
    );
    // A key released while the window is elsewhere never sends keyup, so nothing stays held.
    const releaseKeys = () => {
      this.keysHeld.clear();
      this.hooks.pauseCancel();
    };
    window.addEventListener("blur", releaseKeys, options);
    page.addEventListener("visibilitychange", releaseKeys, options);
    window.addEventListener(
      "blur",
      () => {
        this.drag = undefined;
        this.clearTouch();
      },
      options,
    );
    page.addEventListener(
      "visibilitychange",
      () => {
        if (page.hidden) this.clearTouch();
      },
      options,
    );
  }
}
