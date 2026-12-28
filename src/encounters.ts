// Who appears in each 10-second pass of the route, and how big each enemy is drawn.
// main.ts plays the pass script; this table decides which parts of it run, so pacing
// can be read and changed here without touching the scene code.
import { hullHit, type HullKind } from "./hull-art";
import { passSeconds, routeSeconds, valleyStart } from "./meridian";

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
export const fullRoster: Roster = {
  scouts: "full",
  carrier: true,
  raider: true,
  frigate: true,
  strikers: true,
  stalkers: true,
  bastions: true,
};

/**
 * The pass on which each type joins. Opening joins count from the start of the route; valley joins
 * count from the valley's descent pass, which always stays empty.
 */
export type Joins = {
  raider: number;
  carrier: number;
  frigate: number;
  strikers: number;
  fullScouts: number;
  /** The Reaper's arrival. It changes no roster: it flies over whatever the pass sends. */
  valleyReaper: number;
  valleyStalkers: number;
  valleyFull: number;
};

// Neon Port opens with two light scout passes, then adds the carrier, raider, frigate and strikers
// a pass or two apart, and the full scout flights join on the tenth pass, 90 seconds in, to spread
// the enemies out (Edward's Tune run, 2026-12-18). The Lower Valley opens with the Reaper over light
// scouts, a scary introduction (Edward, 2026-12-14); the full script returns on its third pass and
// the stalkers and roof guns join on its fourth.
export const defaultJoins: Joins = {
  raider: 3,
  carrier: 2,
  frigate: 5,
  strikers: 7,
  fullScouts: 9,
  valleyReaper: 1,
  valleyStalkers: 4,
  valleyFull: 3,
};

const valleyPass = valleyStart / passSeconds;
const openingLength = (joins: Joins) =>
  Math.max(joins.raider, joins.carrier, joins.frigate, joins.strikers, joins.fullScouts);
const valleyReturnLength = (joins: Joins) => Math.max(1, joins.valleyStalkers, joins.valleyFull);

/** The roster for a pass, counted from 0 at the start of the route. */
export function passRoster(pass: number, joins: Joins = defaultJoins): Roster {
  if (pass >= 0 && pass < openingLength(joins)) {
    return {
      ...quiet,
      scouts: pass >= joins.fullScouts ? "full" : "light",
      carrier: pass >= joins.carrier,
      raider: pass >= joins.raider,
      frigate: pass >= joins.frigate,
      strikers: pass >= joins.strikers,
    };
  }
  const valleyIndex = pass - valleyPass;
  if (valleyIndex === 0) return quiet;
  if (valleyIndex > 0 && valleyIndex < valleyReturnLength(joins)) {
    const full = valleyIndex >= joins.valleyFull;
    const stalkers = valleyIndex >= joins.valleyStalkers;
    return {
      scouts: full ? "full" : "light",
      carrier: full,
      raider: full,
      frigate: full,
      strikers: full,
      stalkers,
      bastions: stalkers,
    };
  }
  return fullRoster;
}

/** Route time when the Reaper arrives: the start of its valley join pass. */
export function reaperTime(joins: Joins = defaultJoins) {
  return valleyStart + joins.valleyReaper * passSeconds;
}

/** How long before the Super Warden two more Reapers arrive together (Edward, 2026-12-14). */
export const twinReaperLead = 30;

/**
 * Where a Reaper flies: lane 0 sweeps the middle of the playfield; -1 and 1 keep a twin to the left
 * or right half, a hull's width apart from the other, so the pair never overlap.
 */
export type ReaperLane = -1 | 0 | 1;

export type ReaperArrival = { time: number; lane: ReaperLane };

/** Every Reaper of the route, in arrival order: the valley's opening Reaper, then the twins. */
export function reaperArrivals(joins: Joins = defaultJoins): ReaperArrival[] {
  const twins = routeSeconds - twinReaperLead;
  return [
    { time: reaperTime(joins), lane: 0 },
    { time: twins, lane: -1 },
    { time: twins, lane: 1 },
  ];
}

/**
 * Displayed width of each enemy, in playfield pixels. Every non-scout is at least twice a scout,
 * except strikers: they stay small and fast, pending their interceptor redesign.
 */
export const enemyWidths = {
  scout: 24,
  raider: 60,
  striker: 24,
  stalker: 56,
  carrier: 48,
  frigate: 86,
} as const;

export type EnemyKind = keyof typeof enemyWidths;

/**
 * How fast each enemy flies its designed path by default, as a multiple of that path's speed.
 * Strikers fly 1.35 times faster, from Edward's iPad tuning run on 2026-12-13.
 * Scouts fly at their designed speed again, and stalkers 1.35, carriers and frigates 0.8 times it,
 * from Edward's Tune run on build 7d3dafa (2026-12-18).
 */
export const defaultSpeeds: Record<EnemyKind, number> = {
  scout: 1,
  raider: 1,
  striker: 1.35,
  stalker: 1.35,
  carrier: 0.8,
  frigate: 0.8,
};

// Strikers and stalkers keep the hit areas set at the 2026-12-13 resize, grown with their drawn
// width. The other enemies were redrawn as filled hulls, and their hit areas fit the hull.
const approved = {
  striker: { width: 24, hitHalfWidth: 12 },
  stalker: { width: 36, hitHalfWidth: 18 },
};
const approvedHitHalfHeight = 12;
const isHull = (kind: EnemyKind): kind is EnemyKind & HullKind => !(kind in approved);
const growth = (kind: keyof typeof approved, width: number) => width / approved[kind].width;

/** A roof gun's hit area: the scout's before the redesign, about the turret's size. */
export const bastionGunHit = { halfWidth: 9, halfHeight: 12 };

/** Half-width of an enemy's hit area, in playfield pixels, for its drawn width. */
export function hitHalfWidth(kind: EnemyKind, width: number = enemyWidths[kind]) {
  return isHull(kind) ? hullHit(kind, width).halfWidth : approved[kind].hitHalfWidth * growth(kind, width);
}

/** Half-height of an enemy's hit area, in playfield pixels, for its drawn width. */
export function hitHalfHeight(kind: EnemyKind, width: number = enemyWidths[kind]) {
  return isHull(kind) ? hullHit(kind, width).halfHeight : approvedHitHalfHeight * growth(kind, width);
}
