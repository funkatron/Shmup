// The high scores: the ten best flown in this browser, highest first, kept in local storage under their own key
// (Edward, 2027-01-01: "a proper high score list of the top 10 scores"). Only a flight begun from the title
// enters, and demo flights and invulnerable tune-mode flights never do (Edward, 2026-12-19).

import { readSaved, saveKeys, writeSaved, type SaveStorage } from "./save";

/** Where the one high score was kept before there was a list. */
export const highScoreKey = saveKeys.highScore;
export const scoresKey = saveKeys.scores;

/** The storage calls the high scores need. */
export type ScoreStorage = Pick<SaveStorage, "getItem" | "setItem">;

export type ScoreEntry = { initials: string; score: number };
export const listLength = 10;
/** Every character initials can hold. */
export const initialsSet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.- ";
const initialsLength = 3;
/** The initials offered, and entered under until others are given, when none have been given before. */
export const defaultInitials = "AAA";
/** Whose the score is that was saved before initials were asked for. */
const earlierInitials = "YOU";

/** The list before anyone has played (Edward, 2027-01-01: "Ten preset scores"). */
export const presetScores: readonly ScoreEntry[] = [
  { initials: "SUR", score: 100000 },
  { initials: "REN", score: 90000 },
  { initials: "DER", score: 80000 },
  { initials: "GLA", score: 70000 },
  { initials: "SSM", score: 60000 },
  { initials: "ERI", score: 50000 },
  { initials: "DIA", score: 40000 },
  { initials: "PRT", score: 30000 },
  { initials: "YRD", score: 20000 },
  { initials: "CRN", score: 10000 },
];

const isScore = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0;
/** Whether `value` is three characters that initials can hold. */
export const areInitials = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length === initialsLength &&
  [...value].every((char) => initialsSet.includes(char));
const isEntry = (value: unknown): value is ScoreEntry =>
  typeof value === "object" &&
  value !== null &&
  isScore((value as ScoreEntry).score) &&
  areInitials((value as ScoreEntry).initials);

/** Where `score` would stand, counted from 0, or undefined when it does not make the list. A tie goes below. */
export function rankOf(scores: readonly ScoreEntry[], score: number): number | undefined {
  if (!isScore(score)) return undefined;
  const rank = scores.filter((entry) => entry.score >= score).length;
  return rank < listLength ? rank : undefined;
}

/** A new list with `entry` in its place, or the same scores when it does not make the list. */
export function enterScore(scores: readonly ScoreEntry[], entry: ScoreEntry): ScoreEntry[] {
  const rank = rankOf(scores, entry.score);
  if (rank === undefined) return [...scores];
  return [...scores.slice(0, rank), entry, ...scores.slice(rank)].slice(0, listLength);
}

/** The same list with the entry at `rank` under `initials`. */
export const nameScore = (scores: readonly ScoreEntry[], rank: number, initials: string): ScoreEntry[] =>
  scores.map((entry, place) => (place === rank ? { ...entry, initials } : entry));

/** The saved list as it was written, or undefined when there is none or it is not a list. */
function savedList(storage: ScoreStorage | undefined): unknown[] | undefined {
  const text = readSaved(storage, scoresKey);
  if (text === null) return undefined;
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? list : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The high scores. With no list saved, or one that cannot be read, they are the presets and the high score saved
 * before there was a list, and that is saved. A saved list loses any entry that is not a score under three allowed
 * characters, and is not filled up again.
 */
export function readScores(storage: ScoreStorage | undefined): ScoreEntry[] {
  const list = savedList(storage);
  if (list)
    return list
      .filter(isEntry)
      .map(({ initials, score }) => ({ initials, score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, listLength);
  const earlier = Number(readSaved(storage, highScoreKey));
  const scores = enterScore(presetScores, { initials: earlierInitials, score: earlier });
  saveScores(storage, scores);
  return scores;
}

/** Saves the list; reports whether it was saved. */
export const saveScores = (storage: ScoreStorage | undefined, scores: readonly ScoreEntry[]) =>
  writeSaved(storage, scoresKey, JSON.stringify(scores));

/** A run begun with more lives than this never enters the high scores (proposal P3 in agents/m3-plan.md). */
export const mostLivesForHighScore = 3;

/** Whether a flight's score can enter the high scores: not in the demo, and not while invulnerable. */
export const scoreCounts = (flight: { demo: boolean; invulnerable: boolean }) => !flight.demo && !flight.invulnerable;

/**
 * Whether a flight still counts after its latest points: once any points are earned in the demo or
 * while invulnerable, the rest of that flight never enters the high scores, even if invulnerable is
 * switched off in the Tune panel.
 */
export const stillCounts = (counted: boolean, flight: { demo: boolean; invulnerable: boolean }) =>
  counted && scoreCounts(flight);
