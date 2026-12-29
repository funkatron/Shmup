// Who appears in each 10-second pass of the route, and how big each enemy is drawn.
// main.ts plays each pass; `passScript` here decides what it sends, so pacing can be read and
// changed in one place without touching the scene code.
import { hullHit, type HullKind } from "./hull-art";
import { passSeconds, route, routeSeconds, valleyStart } from "./meridian";

/** One scout flight, across before its pass ends because the next pass takes its sprites back: ships enter one after another from one side, then arc across. */
export type ScoutFlight = { count: number; fromRight: boolean; start: number; spacing: number; altitude: number };

export const scoutFlights = {
  // The full pass: four flights, 20 scouts.
  full: [
    { count: 5, fromRight: false, start: 0.6, spacing: 0.3, altitude: 0 },
    { count: 4, fromRight: true, start: 2.05, spacing: 0.24, altitude: 0 },
    { count: 6, fromRight: false, start: 5.1, spacing: 0.2, altitude: -58 },
    { count: 5, fromRight: true, start: 6.3, spacing: 0.22, altitude: -52 },
  ],
  // A light pass for the build-up: four flights of three, one after another through the pass. It was two,
  // which left the sky empty for four seconds at a time (Edward, 2026-12-29: "too light now").
  light: [
    { count: 3, fromRight: false, start: 0.2, spacing: 0.24, altitude: 0 },
    { count: 3, fromRight: true, start: 2.3, spacing: 0.24, altitude: -52 },
    { count: 3, fromRight: false, start: 4.4, spacing: 0.24, altitude: -58 },
    { count: 3, fromRight: true, start: 6.6, spacing: 0.24, altitude: 0 },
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

/** A pass that sends nothing new. */
export const quiet: Roster = {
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

/** The letters of the pass script below. */
const sends: Record<string, Partial<Roster>> = {
  S: { scouts: "light" },
  SS: { scouts: "full" },
  R: { raider: true },
  C: { carrier: true },
  F: { frigate: true },
  K: { strikers: true },
  T: { stalkers: true },
  G: { bastions: true },
};

/** The roster for a pass written as letters, such as "S R"; "" sends nothing new. */
function send(letters: string): Roster {
  return letters
    .split(" ")
    .filter(Boolean)
    .reduce((roster, letter) => {
      if (!(letter in sends)) throw new Error(`Unknown letter "${letter}" in the pass script`);
      return { ...roster, ...sends[letter] };
    }, quiet);
}

type DistrictId = (typeof route)[number]["id"];

/**
 * What each pass of each district sends, written by hand so that no pass is a crowd (issue #203, Edward,
 * 2026-12-28: "The key is going to be spacing things out more"). S is light scouts, SS full scouts, R the
 * raider, C the carrier, F the frigate, K the strikers, T the stalkers, G the roof guns.
 *
 * - A type new to the pilot flies a pass alone before it is mixed with others.
 * - A pass with a patrol Warden or a Reaper sends nothing else, and the pass before a Warden is light
 *   scouts only, so the heavy gets its entrance. Ships already flying stay ("thin out", his choice).
 * - No pass sends more than three types.
 *
 * It is a first draft to be tuned from his flights; agents/pacing-plan.md has the reasoning.
 */
export const passScript: Record<DistrictId, readonly string[]> = {
  // Scouts, then the carrier, raider, frigate and strikers, each alone and then with company.
  port: ["S", "S", "C", "SS C", "R", "SS R", "F", "S F R", "K", "S K R", "SS F", "S"],
  // Wardens on the first and fifth pass.
  yard: ["", "S R F", "SS C K", "S", "", "S F R", "SS K", "S R K"],
  // The descent, the Reaper alone, then the stalkers alone before the roof guns.
  valley: ["", "", "S", "T", "G SS", "G T S", "G F S", "S"],
  reactor: ["", "S K T", "SS C F", "S", "", "S F R", "SS T K", "S"],
  // The second Warden, then the two Reapers alone. The two last carriers fly the final pass.
  crown: ["", "SS R K", "F T C", "S", "", "", "SS K T", "S R C"],
};

const districtPass = (pass: number) => route.slice(0, pass).filter((section) => section.id === route[pass].id).length;
const rosters: readonly Roster[] = route.map((section, pass) => send(passScript[section.id][districtPass(pass)] ?? ""));

/**
 * The roster for a pass, counted from 0 at the start of the route. Once the route is flown the last
 * pass's roster stands, so its two last carriers fly on as the Super Warden arrives.
 */
export function passRoster(pass: number): Roster {
  return pass < 0 ? quiet : rosters[Math.min(pass, rosters.length - 1)];
}

const kindsOf = (roster: Roster) =>
  (roster.scouts === "none" ? 0 : 1) + Object.values(roster).filter((value) => value === true).length;
/** The most types the script may send in one pass. */
export const mostKindsInAPass = 3;

/** What is wrong with the pass script, one message for each fault; empty when it is sound. */
export function scriptProblems(): string[] {
  const problems: string[] = [];
  for (const [id, script] of Object.entries(passScript)) {
    const passes = route.filter((section) => section.id === id).length;
    if (script.length !== passes) problems.push(`${id} has ${script.length} passes written for ${passes}`);
  }
  route.forEach((section, pass) => {
    const roster = passRoster(pass);
    if (kindsOf(roster) > mostKindsInAPass) problems.push(`pass ${pass} sends more than ${mostKindsInAPass} types`);
    if (section.patrol && kindsOf(roster) > 0) problems.push(`pass ${pass} sends ships with its patrol Warden`);
    if (pass * passSeconds < valleyStart && (roster.stalkers || roster.bastions))
      problems.push(`pass ${pass} sends stalkers or roof guns before the valley`);
  });
  return problems;
}

/** Route time when the Reaper arrives: the valley's second pass, after the empty descent. */
export function reaperTime() {
  return valleyStart + passSeconds;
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
export function reaperArrivals(): ReaperArrival[] {
  const twins = routeSeconds - twinReaperLead;
  return [
    { time: reaperTime(), lane: 0 },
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
