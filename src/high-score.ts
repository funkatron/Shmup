// The high score: the best score flown in this browser, kept in local storage under its own key.
// Demo flights and invulnerable tune-mode flights never set it (Edward, 2026-12-19).

export const highScoreKey = "surrender.highScore.v1";

/** The storage calls the high score needs; window.localStorage has them. */
export type ScoreStorage = Pick<Storage, "getItem" | "setItem">;

/** The saved high score, or 0 when there is none, it cannot be read, or it is not a whole number of points. */
export function readHighScore(storage: ScoreStorage | undefined) {
  try {
    const saved = Number(storage?.getItem(highScoreKey));
    return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
  } catch {
    // Storage can be blocked, as in some private windows; the flight still runs without a saved score.
    return 0;
  }
}

/** Saves `score` as the high score; reports whether it was saved. */
export function saveHighScore(storage: ScoreStorage | undefined, score: number) {
  try {
    storage?.setItem(highScoreKey, String(score));
    return Boolean(storage);
  } catch {
    return false;
  }
}

/** Whether a flight's score can set the high score: not in the demo, and not while invulnerable. */
export const scoreCounts = (flight: { demo: boolean; invulnerable: boolean }) => !flight.demo && !flight.invulnerable;

/**
 * Whether a flight still counts after its latest points: once any points are earned in the demo or
 * while invulnerable, the rest of that flight never sets the high score, even if invulnerable is
 * switched off in the Tune panel.
 */
export const stillCounts = (counted: boolean, flight: { demo: boolean; invulnerable: boolean }) =>
  counted && scoreCounts(flight);

/** The high score after `score` is reached: higher only when the flight counts. */
export const nextHighScore = (high: number, score: number, counts: boolean) => (counts && score > high ? score : high);
