// Leaving the debrief for another flight: the "Fly again" link, and the controller's way to follow it.

/** Where "Fly again" leads: the game's page with the settings this flight was opened with (encounter, loadout, tune). */
export const flyAgainHref = (search: string) => "./" + search;

/** The controller buttons that follow "Fly again": the cannon button and Start. */
export const flyAgainButtons = [0, 9] as const;

/** Whether the controller asks to fly again: a fresh press, once the debrief is showing. */
export function flyAgainPressed({
  held,
  wasHeld,
  debriefShown,
}: {
  held: boolean;
  wasHeld: boolean;
  debriefShown: boolean;
}) {
  return debriefShown && held && !wasHeld;
}
