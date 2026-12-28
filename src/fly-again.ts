// Leaving the debrief for another flight: the "Fly again" link, and the controller's way to follow it.
import { freshPress } from "./actions";

/** Where "Fly again" leads: the game's page with the settings this flight was opened with (encounter, loadout, tune). */
export const flyAgainHref = (search: string) => "./" + search;

/** Which of `count` choices is picked after a press sideways: -1 left, 1 right. It stops at the ends. */
export const moveChoice = (index: number, sideways: number, count: number) =>
  Math.max(0, Math.min(count - 1, index + Math.sign(sideways)));

/** The mark the debrief panel carries once its report has finished typing. */
export const debriefTyped = "typed";

/**
 * Whether the controller asks to fly again: a fresh press, once the debrief's report has been typed out,
 * so a pilot still tapping fire does not skip the score unread.
 */
export function flyAgainPressed({
  held,
  wasHeld,
  debriefRead,
}: {
  held: boolean;
  wasHeld: boolean;
  debriefRead: boolean;
}) {
  return debriefRead && freshPress(held, wasHeld);
}
