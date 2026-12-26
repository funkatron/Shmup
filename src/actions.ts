// What each controller button and key does. The game asks whether an action is held and never names a
// button number itself, so a controller that numbers its buttons differently is handled only here.

/** The parts of a controller the game reads; a browser Gamepad has them. */
export type PadInput = { id?: string; buttons: readonly { pressed: boolean }[]; axes: readonly number[] };

/**
 * `pad` lists standard gamepad button numbers, which go by position: 0 is the bottom face button, 1 the
 * right, 2 the left and 3 the top. `keys` lists KeyboardEvent codes. Both hands' usual positions work on
 * the keyboard, so arrows pair with Z/X/C and WASD pairs with J/K/L.
 */
export const actionMap = {
  up: { pad: [12], keys: ["ArrowUp", "KeyW"] },
  down: { pad: [13], keys: ["ArrowDown", "KeyS"] },
  left: { pad: [14], keys: ["ArrowLeft", "KeyA"] },
  right: { pad: [15], keys: ["ArrowRight", "KeyD"] },
  cannon: { pad: [0], keys: ["KeyZ", "KeyJ", "Space"] },
  missiles: { pad: [2], keys: ["KeyX", "KeyK"] },
  formation: { pad: [3], keys: ["KeyC", "KeyL"] },
  /** Changing gear, and the hold-to-slow trial (src/speed-control.ts), share a button, because only one is on at a time. */
  slow: { pad: [1], keys: ["ShiftLeft", "ShiftRight"] },
  gear: { pad: [1], keys: ["KeyE"] },
  pause: { pad: [9], keys: ["KeyP", "Escape"] },
  /** Shows or hides the touch deck, so a desktop without touch can bring it back (Edward, 2026-12-19). */
  controls: { pad: [], keys: ["KeyH"] },
  /** Follows the debrief's "Fly again": the cannon button and Start. Enter follows the focused link itself. */
  flyAgain: { pad: [0, 9], keys: [] },
} as const satisfies Record<string, { pad: readonly number[]; keys: readonly string[] }>;
export type Action = keyof typeof actionMap;
export const actions = Object.keys(actionMap) as Action[];

export type PadLayout = "position" | "letters";

/**
 * Controllers that number the face buttons by their printed letters (A 0, B 1, X 2, Y 3) on a Super
 * Nintendo layout, although they report the "standard" mapping. Measured: Edward's 8BitDo Lite 2 in iPad
 * Safari, 2026-12-25. Matched exactly, because a longer name holding this one has not been measured.
 */
const letterNumberedPadIds: readonly string[] = ["Pro Controller Extended Gamepad"];

/** By-letter number of each face button, from its number by position. Every other button is the same in both. */
const letterNumbers: Readonly<Record<number, number>> = { 0: 1, 1: 0, 2: 3, 3: 2 };

/** How the controller called `id` numbers its face buttons. */
export const padLayout = (id: string | undefined): PadLayout =>
  id !== undefined && letterNumberedPadIds.includes(id) ? "letters" : "position";

/** The numbers `action`'s buttons arrive as on the controller called `id`. */
export function padButtons(id: string | undefined, action: Action): readonly number[] {
  const byPosition: readonly number[] = actionMap[action].pad;
  return padLayout(id) === "letters" ? byPosition.map((button) => letterNumbers[button] ?? button) : byPosition;
}

/** Whether the controller holds any button of `action`. No controller holds nothing. */
export function padHolds(pad: PadInput | null | undefined, action: Action): boolean {
  return !!pad && padButtons(pad.id, action).some((button) => pad.buttons[button]?.pressed);
}

/** A press that was not down on the frame before. */
export const freshPress = (held: boolean, wasHeld: boolean) => held && !wasHeld;
