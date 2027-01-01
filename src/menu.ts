// A menu as plain functions: which buttons are held, which of them count as presses this frame, and what a
// press does to a list of rows. No Phaser, page or storage, so the title, the options and the pause menu share
// it and a test can drive it. Drawing and what a chosen row does stay with the caller.
import { actionMap, padHolds, type PadInput } from "./actions";
import { padDirection } from "./steering";

/** A row that is chosen, or one whose value is stepped sideways between its limits. */
export type MenuRow =
  | { id: string; label: string; kind: "action" }
  | { id: string; label: string; kind: "value"; value: string; atMin: boolean; atMax: boolean };

/** The menu's six buttons: held now, or pressed this frame. */
export type MenuPress = { up: boolean; down: boolean; left: boolean; right: boolean; confirm: boolean; back: boolean };
export const noPress: MenuPress = { up: false, down: false, left: false, right: false, confirm: false, back: false };

export type MenuEvent =
  | { kind: "move"; index: number }
  | { kind: "choose"; id: string }
  | { kind: "change"; id: string; step: -1 | 1 }
  | { kind: "back" };

/** The keys that choose and go back in a menu. The steering keys move through it. */
export const menuKeys = {
  confirm: ["Enter", "Space", "KeyZ"],
  back: ["Escape", "Backspace"],
} as const;

/** A held direction presses again after `first` seconds, and then every `every` seconds. */
export const menuRepeat = { first: 0.4, every: 0.12 };

const directions = ["up", "down", "left", "right"] as const;
const buttons = [...directions, "confirm", "back"] as const;

/** What is held now, from the controller and the held keys. `keys` holds KeyboardEvent codes. */
export function menuHeld(pad: PadInput | null | undefined, keys: ReadonlySet<string>): MenuPress {
  const key = (codes: readonly string[]) => codes.some((code) => keys.has(code));
  const stick = padDirection(pad);
  return {
    up: stick.y < 0 || key(actionMap.up.keys),
    down: stick.y > 0 || key(actionMap.down.keys),
    left: stick.x < 0 || key(actionMap.left.keys),
    right: stick.x > 0 || key(actionMap.right.keys),
    confirm: padHolds(pad, "menuConfirm") || key(menuKeys.confirm),
    back: padHolds(pad, "menuBack") || key(menuKeys.back),
  };
}

/** What `stepMenuInput` remembers between frames. */
export type MenuInputState = {
  /** A button counts only once it has been seen let go, so the press that opened the menu chooses nothing in it. */
  armed: MenuPress;
  /** What counted as held on the frame before. */
  was: MenuPress;
  /** How long the same directions have been held, and when they next press again. */
  heldSeconds: number;
  repeatAt: number;
};

/** The state for a menu that has just opened. */
export const newMenuInput = (): MenuInputState => ({
  armed: { ...noPress },
  was: { ...noPress },
  heldSeconds: 0,
  repeatAt: menuRepeat.first,
});

/**
 * Turns held buttons into this frame's presses: each button once as it goes down, and a held direction again
 * after a wait and then steadily. Choosing and going back never repeat.
 */
export function stepMenuInput(state: MenuInputState, held: MenuPress, seconds: number): MenuPress {
  const now = { ...noPress };
  const press = { ...noPress };
  for (const button of buttons) {
    if (!held[button]) state.armed[button] = true;
    now[button] = held[button] && state.armed[button];
    press[button] = now[button] && !state.was[button];
  }
  const sameDirections = directions.every((way) => now[way] === state.was[way]);
  if (sameDirections && directions.some((way) => now[way])) {
    state.heldSeconds += seconds;
    if (state.heldSeconds >= state.repeatAt) {
      state.repeatAt += menuRepeat.every;
      for (const way of directions) press[way] ||= now[way];
    }
  } else {
    state.heldSeconds = 0;
    state.repeatAt = menuRepeat.first;
  }
  state.was = now;
  return press;
}

/**
 * Applies one frame's presses to `rows`, with the row at `index` in focus. Up and down stop at the ends. Sideways
 * steps a value row unless it is at that limit; choosing takes an action row.
 */
export function stepMenu(
  rows: readonly MenuRow[],
  index: number,
  press: MenuPress,
): { index: number; events: MenuEvent[] } {
  const events: MenuEvent[] = [];
  const row = rows[index];
  if (!row) return { index, events };
  if (press.back) events.push({ kind: "back" });
  if (row.kind === "action" && press.confirm) events.push({ kind: "choose", id: row.id });
  // A thumb rolling down the D-pad often presses a diagonal, which must not change the value it is leaving.
  if (row.kind === "value" && !press.up && !press.down) {
    if (press.left && !row.atMin) events.push({ kind: "change", id: row.id, step: -1 });
    if (press.right && !row.atMax) events.push({ kind: "change", id: row.id, step: 1 });
  }
  const moved = Math.max(0, Math.min(rows.length - 1, index + Number(press.down) - Number(press.up)));
  if (moved !== index) events.push({ kind: "move", index: moved });
  return { index: moved, events };
}

/** The row under a point `y` down the playfield, for a tap; none between rows or outside them. */
export function rowAt(layout: readonly { y: number; height: number }[], y: number): number | undefined {
  const index = layout.findIndex((row) => y >= row.y && y < row.y + row.height);
  return index < 0 ? undefined : index;
}
