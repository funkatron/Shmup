// Values saved in this browser: every key the game saves under, and safe calls to read, write and remove
// them. Storage can be blocked or full, as in some private windows and embedded views; the game then runs
// without saved values.

/** Renaming a key loses what players saved under it. New keys are `surrender.<name>.v1`. */
export const saveKeys = {
  /** Text of a whole number above 0: the one high score kept before there was a list. Read, never written. */
  highScore: "surrender.highScore.v1",
  /** JSON of the high scores, ten at most and highest first (`ScoreEntry[]` in src/high-score.ts). */
  scores: "surrender.scores.v1",
  /** The three initials given last, offered first for the next high score. */
  initials: "surrender.initials.v1",
  /** JSON of the Tune panel's values (`Tuning` in src/tuning.ts). */
  tuning: "shmup.tuning",
  /** "true" or "false". */
  muted: "shmup.muted",
  /** JSON of the player's options (`Options` in src/options.ts). */
  options: "surrender.options.v1",
} as const;

export type SaveStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Local storage, or nothing where the browser blocks it. */
export function browserStorage(): SaveStorage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** The text saved under `key`, or null when there is none or it cannot be read. */
export function readSaved(storage: Pick<SaveStorage, "getItem"> | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Saves `text` under `key`; reports whether it was saved. */
export function writeSaved(storage: Pick<SaveStorage, "setItem"> | undefined, key: string, text: string): boolean {
  return attempt(storage, (available) => available.setItem(key, text));
}

/** Removes what is saved under `key`; reports whether the storage allowed it. */
export function removeSaved(storage: Pick<SaveStorage, "removeItem"> | undefined, key: string): boolean {
  return attempt(storage, (available) => available.removeItem(key));
}

function attempt<Available>(storage: Available | undefined, change: (available: Available) => void): boolean {
  if (!storage) return false;
  try {
    change(storage);
    return true;
  } catch {
    return false;
  }
}
