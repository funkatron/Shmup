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
  bomb: { pad: [1], keys: ["KeyB"] },
  /** Select (−). */
  gear: { pad: [8], keys: ["KeyE"] },
  pause: { pad: [9], keys: ["KeyP", "Escape"] },
  /** Shows or hides the touch deck, so a desktop without touch can bring it back (Edward, 2026-12-19). */
  controls: { pad: [], keys: ["KeyH"] },
  /** Follows the debrief's "Fly again": the cannon button and Start. Enter follows the focused link itself. */
  flyAgain: { pad: [0, 9], keys: [] },
  /**
   * Chooses the menu row in focus, and leaves a menu: the cannon button or Start, and the bomb button. Their keys
   * are in src/menu.ts, because Space and Escape already fire the cannon and pause the flight.
   */
  menuConfirm: { pad: [0, 9], keys: [] },
  menuBack: { pad: [1], keys: [] },
} as const satisfies Record<string, { pad: readonly number[]; keys: readonly string[] }>;
export type Action = keyof typeof actionMap;
export const actions = Object.keys(actionMap) as Action[];

export type PadLayout = "position" | "letters" | "sn30Mac";

/**
 * Controllers that number the face buttons by their printed letters (A 0, B 1, X 2, Y 3) on a Super
 * Nintendo layout, although they report the "standard" mapping. Measured with the controller test in iPad
 * Safari: Edward's 8BitDo Lite 2, 2026-12-25, and his SN30 Pro, 2026-12-28, in that order. Select was
 * measured as 8 on the SN30 Pro; the Lite 2 numbers every other button the same way. Matched
 * exactly, because a longer name holding one of these has not been measured.
 */
const letterNumberedPadIds: readonly string[] = ["Pro Controller Extended Gamepad", "8Bitdo SN30 Pro Extended Gamepad"];

/**
 * Edward's 8BitDo SN30 Pro over Bluetooth in Chrome on a Mac, which reports no mapping. Measured with
 * the controller test, 2026-12-26: bottom 1, right 0, left 4, top 3, Start 11. Matched exactly.
 * Select is taken as 10, the number before Start where controllers count this way; it has not been measured.
 */
const sn30MacPadIds: readonly string[] = ["8Bitdo SN30 Pro (Vendor: 2dc8 Product: 6101)"];

/** The number each button arrives as, from its number by position. A button not listed is the same in both. */
const layoutNumbers: Readonly<Record<PadLayout, Readonly<Record<number, number>>>> = {
  position: {},
  letters: { 0: 1, 1: 0, 2: 3, 3: 2 },
  sn30Mac: { 0: 1, 1: 0, 2: 4, 3: 3, 8: 10, 9: 11 },
};

/**
 * Controllers whose d-pad is not four buttons but one "hat" axis. Chrome reports the eight ways as
 * eight evenly spaced values from -1 (up) clockwise to 1 (up and left), and a value outside them at rest.
 * Not measured on Edward's SN30 Pro: this is Chrome's usual report for a controller with no mapping.
 */
const hatAxis: Readonly<Partial<Record<PadLayout, number>>> = { sn30Mac: 9 };
const hatWays = 8;
const hatStep = 2 / (hatWays - 1);
const hatTolerance = 0.05;
/** The d-pad actions held at each of the hat's eight ways, clockwise from up. */
const hatHeld: readonly (readonly Action[])[] = [
  ["up"],
  ["up", "right"],
  ["right"],
  ["down", "right"],
  ["down"],
  ["down", "left"],
  ["left"],
  ["up", "left"],
];

/** The d-pad actions a hat axis value holds; none at rest. */
export function hatActions(value: number | undefined): readonly Action[] {
  if (value === undefined) return [];
  const way = Math.round((value + 1) / hatStep);
  const onWay = way >= 0 && way < hatWays && Math.abs(value - (way * hatStep - 1)) <= hatTolerance;
  return onWay ? hatHeld[way] : [];
}

/** How the controller called `id` numbers its buttons. */
export function padLayout(id: string | undefined): PadLayout {
  if (id === undefined) return "position";
  if (letterNumberedPadIds.includes(id)) return "letters";
  return sn30MacPadIds.includes(id) ? "sn30Mac" : "position";
}

const dpad: readonly Action[] = ["up", "down", "left", "right"];

/** The numbers `action`'s buttons arrive as on the controller called `id`; none for a d-pad that is a hat axis. */
export function padButtons(id: string | undefined, action: Action): readonly number[] {
  const layout = padLayout(id);
  if (hatAxis[layout] !== undefined && dpad.includes(action)) return [];
  const byPosition: readonly number[] = actionMap[action].pad;
  return byPosition.map((button) => layoutNumbers[layout][button] ?? button);
}

/** Whether the controller holds any button of `action`. No controller holds nothing. */
export function padHolds(pad: PadInput | null | undefined, action: Action): boolean {
  if (!pad) return false;
  const hat = hatAxis[padLayout(pad.id)];
  if (hat !== undefined && hatActions(pad.axes[hat]).includes(action)) return true;
  return padButtons(pad.id, action).some((button) => pad.buttons[button]?.pressed);
}

/** A press that was not down on the frame before. */
export const freshPress = (held: boolean, wasHeld: boolean) => held && !wasHeld;
