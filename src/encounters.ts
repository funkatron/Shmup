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
 * count from the valley's fly-in pass, which always stays empty.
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

// Neon Port opens with two light scout passes, then adds one enemy type per pass, and the full
// script starts with the sixth pass, 50 seconds in. The Lower Valley opens with the Reaper over
// light scouts, a scary introduction (Edward, 2026-12-14); the stalkers and roof guns join two
// passes later, then the full script follows.
export const defaultJoins: Joins = {
  raider: 2,
  carrier: 3,
  frigate: 4,
  strikers: 5,
  fullScouts: 5,
  valleyReaper: 1,
  valleyStalkers: 3,
  valleyFull: 4,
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

// Drift centre and swing for each lane, and the band it keeps to when it closes in to strike.
const reaperLanes: Record<ReaperLane, { center: number; swing: number; min: number; max: number }> = {
  [-1]: { center: 90, swing: 50, min: 40, max: 140 },
  0: { center: 180, swing: 100, min: 40, max: 320 },
  1: { center: 270, swing: 50, min: 220, max: 320 },
};

/** A Reaper's drift target between attacks, for its lane and flight phase. The right twin mirrors the left. */
export function reaperDrift(lane: ReaperLane, phase: number) {
  const { center, swing } = reaperLanes[lane];
  const mirror = lane === 1 ? -1 : 1;
  return {
    x: center + mirror * swing * Math.sin(phase * 1.1),
    y: 120 + 125 * (0.5 - 0.5 * Math.cos(phase * 0.9)),
  };
}

/** The x a Reaper closes to while it strikes: over the ship, but within its lane. */
export function reaperAttackX(lane: ReaperLane, shipX: number) {
  const { min, max } = reaperLanes[lane];
  return Math.min(max, Math.max(min, shipX));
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
  frigate: 72,
} as const;

export type EnemyKind = keyof typeof enemyWidths;

/**
 * How fast each enemy flies its designed path by default, as a multiple of that path's speed.
 * Strikers fly 1.35 times faster, from Edward's iPad tuning run on 2026-12-13.
 */
export const defaultSpeeds: Record<EnemyKind, number> = {
  scout: 1,
  raider: 1,
  striker: 1.35,
  stalker: 1,
  carrier: 1,
  frigate: 1,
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
