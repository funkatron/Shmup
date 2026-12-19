// Keyboard play, for a desktop browser with no controller (issue #49). The key map is a first proposal:
// both hands' usual positions work, so arrows pair with Z/X/C and WASD pairs with J/K/L.
export const keyMap = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
  cannon: ["KeyZ", "KeyJ", "Space"],
  missiles: ["KeyX", "KeyK"],
  formation: ["KeyC", "KeyL"],
  pause: ["KeyP", "Escape"],
  /** Shows or hides the touch deck, so a desktop without touch can bring it back (Edward, 2026-12-19). */
  controls: ["KeyH"],
} as const;
type KeyRole = keyof typeof keyMap;

/** The line shown above the playfield once a key has been used. */
export const keyboardHint = "Arrows or WASD steer · Z cannon · X missiles · C formation · P pause · H controls";

const roleOf = new Map<string, KeyRole>(
  (Object.keys(keyMap) as KeyRole[]).flatMap((role) => keyMap[role].map((code) => [code, role] as const)),
);

/** What a key does in the game, if anything. `code` is a KeyboardEvent.code, so layouts other than QWERTY keep the positions. */
export const keyRole = (code: string): KeyRole | undefined => roleOf.get(code);

/** What the held keys ask for: an eight-way direction and the two triggers. Opposite keys cancel. */
export function keyboardInput(held: ReadonlySet<string>) {
  const down = (role: KeyRole) => Number(keyMap[role].some((code) => held.has(code)));
  return {
    x: down("right") - down("left"),
    y: down("down") - down("up"),
    cannon: down("cannon") === 1,
    missiles: down("missiles") === 1,
  };
}

/** Typing in a field, or pressing a focused button or link, belongs to the page and not to the game. */
export function keyBelongsToPage(tagName: string | undefined, editable: boolean, code: string, dialogOpen = false) {
  // An open dialog owns every key, so Escape closes it and does not pause the flight underneath.
  if (dialogOpen) return true;
  const tag = tagName?.toLowerCase();
  if (editable || tag === "input" || tag === "textarea" || tag === "select") return true;
  // Space and Enter press a focused button or follow a focused link; every other key still flies the ship.
  return (tag === "button" || tag === "a" || tag === "summary") && (code === "Space" || code === "Enter");
}
