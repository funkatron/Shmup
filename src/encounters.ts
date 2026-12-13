// Who appears in each 10-second pass of the route, and how big each enemy is drawn.
// main.ts plays the pass script; this table decides which parts of it run, so pacing
// can be read and changed here without touching the scene code.
import { passSeconds, valleyStart } from "./meridian";

/** One scout flight: ships enter one after another from one side, then arc across. */
export type ScoutFlight = { count: number; fromRight: boolean; start: number; spacing: number; altitude: number };

export const scoutFlights = {
  // The full pass: four flights, 20 scouts.
  full: [
    { count: 5, fromRight: false, start: 0.6, spacing: 0.3, altitude: 0 },
    { count: 4, fromRight: true, start: 2.05, spacing: 0.24, altitude: 0 },
    { count: 6, fromRight: false, start: 5.1, spacing: 0.2, altitude: -58 },
    { count: 5, fromRight: true, start: 6.45, spacing: 0.22, altitude: -52 },
  ],
  // A light pass for the build-up: two flights of three.
  light: [
    { count: 3, fromRight: false, start: 0.6, spacing: 0.3, altitude: 0 },
    { count: 3, fromRight: true, start: 5.1, spacing: 0.24, altitude: -52 },
  ],
} satisfies Record<string, ScoutFlight[]>;

export type ScoutSet = keyof typeof scoutFlights;

/**
 * Which enemies may appear during a pass. Each still follows its own rules: stalkers and
 * Bastion guns exist only from the valley on, and the patrol Warden only on its set passes.
 */
export type Roster = {
  scouts: ScoutSet | "none";
  carrier: boolean;
  raider: boolean;
  frigate: boolean;
  strikers: boolean;
  stalkers: boolean;
  bastions: boolean;
};

const quiet: Roster = {
  scouts: "none",
  carrier: false,
  raider: false,
  frigate: false,
  strikers: false,
  stalkers: false,
  bastions: false,
};
const scoutsOnly: Roster = { ...quiet, scouts: "light" };
export const fullRoster: Roster = {
  scouts: "full",
  carrier: true,
  raider: true,
  frigate: true,
  strikers: true,
  stalkers: true,
  bastions: true,
};

// Neon Port opens with two light scout passes, then adds one enemy type per pass.
// The full script starts with the sixth pass, 50 seconds in.
const opening: Roster[] = [
  scoutsOnly,
  scoutsOnly,
  { ...scoutsOnly, raider: true },
  { ...scoutsOnly, raider: true, carrier: true },
  { ...scoutsOnly, raider: true, carrier: true, frigate: true },
];

// The Lower Valley's first pass is the combat-free fly-in. Combat then returns with light
// scouts, adds the stalkers and roof guns, and the full script follows.
const valleyReturn: Roster[] = [quiet, scoutsOnly, { ...scoutsOnly, stalkers: true, bastions: true }];
const valleyPass = valleyStart / passSeconds;

/** The roster for a pass, counted from 0 at the start of the route. */
export function passRoster(pass: number): Roster {
  if (pass >= 0 && pass < opening.length) return opening[pass];
  const valleyIndex = pass - valleyPass;
  if (valleyIndex >= 0 && valleyIndex < valleyReturn.length) return valleyReturn[valleyIndex];
  return fullRoster;
}

/** Route time when the Reaper arrives: the first full-density valley pass. */
export const reaperTime = valleyStart + valleyReturn.length * passSeconds;

/**
 * Displayed width of each enemy, in playfield pixels. Every non-scout is at least twice a scout,
 * except strikers: they stay small and fast, pending their interceptor redesign.
 */
export const enemyWidths = {
  scout: 24,
  raider: 48,
  striker: 24,
  stalker: 48,
  carrier: 48,
  frigate: 60,
} as const;

export type EnemyKind = keyof typeof enemyWidths;

// Sizes before the 2026-12-13 resize. Hit areas grow by the same factor as the drawn width,
// so each hull keeps its approved proportions. Every enemy's hit area was 24 pixels tall.
const approved: Record<EnemyKind, { width: number; hitHalfWidth: number }> = {
  scout: { width: 24, hitHalfWidth: 9 },
  raider: { width: 34, hitHalfWidth: 12.5 },
  striker: { width: 24, hitHalfWidth: 12 },
  stalker: { width: 36, hitHalfWidth: 18 },
  carrier: { width: 40, hitHalfWidth: 16 },
  frigate: { width: 40, hitHalfWidth: 16 },
};
const approvedHitHalfHeight = 12;
const growth = (kind: EnemyKind) => enemyWidths[kind] / approved[kind].width;

/** Half-width of an enemy's hit area, in playfield pixels. */
export function hitHalfWidth(kind: EnemyKind) {
  return approved[kind].hitHalfWidth * growth(kind);
}

/** Half-height of an enemy's hit area, in playfield pixels. */
export function hitHalfHeight(kind: EnemyKind) {
  return approvedHitHalfHeight * growth(kind);
}
