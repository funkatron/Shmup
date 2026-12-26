// Keyboard play, for a desktop browser with no controller (issue #49). Which key does what is in src/actions.ts.
import { actionMap, actions, type Action } from "./actions";

/** The line shown above the playfield once a key has been used. */
export const keyboardHint =
  "Arrows or WASD steer · Z cannon · X missiles · C formation · E speed · P pause · H controls";

const roleOf = new Map<string, Action>(
  actions.flatMap((action) => actionMap[action].keys.map((code) => [code, action] as const)),
);

/** What a key does in the game, if anything. `code` is a KeyboardEvent.code, so layouts other than QWERTY keep the positions. */
export const keyRole = (code: string): Action | undefined => roleOf.get(code);

/** What the held keys ask for: an eight-way direction the two triggers and slow. Opposite keys cancel. */
export function keyboardInput(held: ReadonlySet<string>) {
  const down = (action: Action) => Number(actionMap[action].keys.some((code) => held.has(code)));
  return {
    x: down("right") - down("left"),
    y: down("down") - down("up"),
    cannon: down("cannon") === 1,
    missiles: down("missiles") === 1,
    slow: down("slow") === 1,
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
