// Leaving the debrief for another flight: the "Fly again" link, and the controller's way to follow it.

/** Where "Fly again" leads: the game's page with the settings this flight was opened with (encounter, loadout, tune). */
export const flyAgainHref = (search: string) => "./" + search;

/** The controller buttons that follow "Fly again": the cannon button and Start. */
export const flyAgainButtons = [0, 9] as const;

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
  return debriefRead && held && !wasHeld;
}
