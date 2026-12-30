// Who appears in each 10-second pass of the route, and how big each enemy is drawn.
// main.ts plays each pass; `passScript` here decides what it sends, so pacing can be read and
// changed in one place without touching the scene code.
import { hullHit, type HullKind } from "./hull-art";
import { districtStarts, passSeconds, route, routeSeconds, valleyStart } from "./meridian";
import { scoutEntryProgress, scoutExitProgress, scoutRules } from "./scout";
import { scoutPathSeconds, type ScoutPath } from "./scout-paths";

/**
 * One scout flight. `path` is how it moves (src/scout-paths.ts); left out, it crosses the screen in an arc. On a
 * crossing, `shape` "vee" flies the ships as a V behind the leader where they would follow in a file. A flight
 * that takes station holds `row` of the rows.
 */
export type ScoutFlight = {
  count: number;
  fromRight: boolean;
  start: number;
  spacing: number;
  altitude: number;
  path?: ScoutPath;
  shape?: "file" | "vee";
  row?: number;
};

const left = false;
const right = true;
const flight = (count: number, fromRight: boolean, start: number, more: Partial<ScoutFlight> = {}): ScoutFlight => ({
  count,
  fromRight,
  start,
  spacing: 0.24,
  altitude: 0,
  ...more,
});

/**
 * The scout sets the pass script sends. Edward, 2026-12-29, after killing 1,034 scouts in one flight: "I think
 * we have too many scouts. Also they should vary movement more and become more complex in their formations."
 * So each set is small, and no two move alike. The script's S takes the light sets in turn and SS the full ones.
 */
export const scoutFlights = {
  // Light: six to eight ships.
  sweep: [flight(4, left, 0.4), flight(3, right, 4.2, { shape: "vee", altitude: -20 })],
  swoop: [flight(6, left, 0.6, { path: "loop", spacing: 0.22 })],
  arches: [flight(4, right, 0.4, { path: "arch" }), flight(3, left, 3.6, { path: "arch" })],
  ring: [flight(7, left, 0.3, { path: "spiral", spacing: 0.3 })],
  // Full: ten to twelve.
  ranks: [
    flight(5, left, 0.2, { path: "station", spacing: 0.2 }),
    flight(5, right, 0.5, { path: "station", spacing: 0.2, row: 1 }),
  ],
  storm: [flight(6, right, 0.3, { path: "spiral", spacing: 0.3 }), flight(5, left, 4.4, { shape: "vee" })],
  parade: [
    flight(5, left, 0.3, { path: "loop", spacing: 0.22 }),
    flight(5, right, 3.2, { path: "loop", spacing: 0.22 }),
  ],
} satisfies Record<string, ScoutFlight[]>;

export type ScoutSet = keyof typeof scoutFlights;
export const lightScoutSets = ["sweep", "swoop", "arches", "ring"] as const satisfies readonly ScoutSet[];
export const fullScoutSets = ["ranks", "storm", "parade"] as const satisfies readonly ScoutSet[];

/** How far behind and to the side of its leader each rank of a V flies, in pixels. */
const veeRank = { behind: 22, aside: 17 };

/** Each ship of a flight: when it enters, how high it flies, and its place in the flight. */
export function flightShips({ count, start, spacing, altitude, fromRight, shape, row = 0 }: ScoutFlight) {
  const rate = fromRight ? scoutRules.rateRight : scoutRules.rateLeft;
  return Array.from({ length: count }, (_, index) => {
    // In a V the ships pair off behind the leader, one above its line and one below.
    const rank = Math.ceil(index / 2);
    const lag = shape === "vee" ? (rank * veeRank.behind) / rate : spacing * index;
    const last = shape === "vee" ? (Math.ceil((count - 1) / 2) * veeRank.behind) / rate : spacing * (count - 1);
    return {
      entry: start + lag,
      altitude: altitude + (shape === "vee" ? (index % 2 ? -1 : 1) * rank * veeRank.aside : 0),
      slot: { index, count, lag, row, last },
    };
  });
}

/** Seconds after a set begins until its last scout has left the screen, at scout speed 1. */
export function flightSetSeconds(flights: readonly ScoutFlight[]) {
  return Math.max(
    ...flights.flatMap((flown) =>
      flightShips(flown).map(({ entry, slot }) => {
        const path = flown.path ?? "cross";
        const rate = flown.fromRight ? scoutRules.rateRight : scoutRules.rateLeft;
        const aloft = path === "cross" ? (scoutExitProgress - scoutEntryProgress) / rate : scoutPathSeconds(path, slot);
        return entry + aloft;
      }),
    ),
  );
}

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
  scouts: "ranks",
  carrier: true,
  raider: true,
  frigate: true,
  strikers: true,
  stalkers: true,
  bastions: true,
};

/** The letters of the pass script below. S and SS stand for the next light or full scout set in turn. */
const sends: Record<string, Partial<Roster>> = {
  R: { raider: true },
  C: { carrier: true },
  F: { frigate: true },
  K: { strikers: true },
  T: { stalkers: true },
  G: { bastions: true },
};

type DistrictId = (typeof route)[number]["id"];

/**
 * What each pass of each district sends, written by hand. S is a light scout set, SS a full one, R the
 * raiders, C the carrier, F the frigate, K the strikers, T the stalkers, G the roof guns.
 *
 * Edward, 2026-12-29, after a flight with 1,034 scouts shot down and fewer than twenty of most other types:
 * "We need much more diversity." So scouts are in fewer than half the passes, and every other type flies
 * often. That day he also allowed two heavy types at a time (src/pacing.ts), so a Warden's or a Reaper's
 * pass may send another type with it.
 *
 * - A type new to the pilot flies a pass alone, or with scouts, before it is mixed with others.
 * - The Lower Valley's first Reaper still has its entrance to itself.
 * - No pass sends more than three types, or more than two heavy ones.
 * - A carrier flies in half the passes, seven of them in Neon Port. The day after, he asked for half as many chips
 *   again as the fourteen passes of 2026-12-29 gave. It brings a chip and fires nothing, so it does not count
 *   among a pass's types. Edward, 2026-12-29: "Carriers drop power-ups. I think we
 *   need to increase their numbers."
 */
export const passScript: Record<DistrictId, readonly string[]> = {
  // Scouts, then the raiders, carrier, strikers and frigate, each alone first.
  port: ["S", "R", "S C", "K", "SS R C", "F", "K R C", "S F C", "C K", "R F", "SS K C", "F R C"],
  // Wardens on the first and fifth pass, each with one more type.
  yard: ["K", "R F", "S C K", "F R C", "R", "SS F C", "K R", "S F C"],
  // The descent, the Reaper alone, then the stalkers alone before the roof guns.
  valley: ["", "", "T", "S T C", "G R", "G T F C", "G K S", "T R C"],
  reactor: ["T", "K R", "SS F C", "T R C", "F", "S K C", "T F", "R K C"],
  // The second Warden's two passes, and the two Reapers on the sixth. The two last carriers fly the final pass.
  crown: ["R", "SS K C", "F T", "T R C", "K", "T C", "SS F", "S R C"],
};

const districtPass = (pass: number) => route.slice(0, pass).filter((section) => section.id === route[pass].id).length;
const turns = { S: 0, SS: 0 };
const rosters: readonly Roster[] = route.map((section, pass) =>
  (passScript[section.id][districtPass(pass)] ?? "")
    .split(" ")
    .filter(Boolean)
    .reduce((roster, letter) => {
      if (letter === "S") return { ...roster, scouts: lightScoutSets[turns.S++ % lightScoutSets.length] };
      if (letter === "SS") return { ...roster, scouts: fullScoutSets[turns.SS++ % fullScoutSets.length] };
      if (!(letter in sends)) throw new Error(`Unknown letter "${letter}" in the pass script`);
      return { ...roster, ...sends[letter] };
    }, quiet),
);

/**
 * The roster for a pass, counted from 0 at the start of the route. Once the route is flown the last
 * pass's roster stands, so its two last carriers fly on as the Super Warden arrives.
 */
export function passRoster(pass: number): Roster {
  return pass < 0 ? quiet : rosters[Math.min(pass, rosters.length - 1)];
}

const kindsOf = (roster: Roster) =>
  (roster.scouts === "none" ? 0 : 1) +
  Object.entries(roster).filter(([type, value]) => value === true && type !== "carrier").length;
/** The most types the script may send in one pass, carriers left out, and the most heavy ones, a Warden or Reaper it brings included. */
export const mostKindsInAPass = 3;
export const mostHeavyKindsInAPass = 2;

/** The heavy types pass `pass` brings: those of its roster, its patrol Warden and any Reaper arriving in it. */
export function passHeavies(pass: number): ("warden" | "reaper" | "stalkers" | "frigate" | "raider")[] {
  const roster = passRoster(pass);
  const start = pass * passSeconds;
  const reaper = reaperArrivals().some(({ time }) => time >= start && time < start + passSeconds);
  return [
    ...(route[pass]?.patrol ? (["warden"] as const) : []),
    ...(reaper ? (["reaper"] as const) : []),
    ...(["stalkers", "frigate", "raider"] as const).filter((type) => roster[type]),
  ];
}

/** From Arc Reactor on, raiders come as a pair: the second follows the first in, this long after, from the other side. */
export const raiderPairStart = districtStarts.find((district) => district.id === "reactor")!.time;
export const raiderWingSeconds = 1.1;

/** The pass in which the script first sends each type, for whatever may not come before it has been met. */
export const firstPassWith = (type: "raider" | "frigate" | "strikers" | "stalkers") =>
  route.findIndex((_, pass) => passRoster(pass)[type]);

/** What is wrong with the pass script, one message for each fault; empty when it is sound. */
export function scriptProblems(): string[] {
  const problems: string[] = [];
  for (const [id, script] of Object.entries(passScript)) {
    const passes = route.filter((section) => section.id === id).length;
    if (script.length !== passes) problems.push(`${id} has ${script.length} passes written for ${passes}`);
  }
  route.forEach((_, pass) => {
    const roster = passRoster(pass);
    if (kindsOf(roster) > mostKindsInAPass) problems.push(`pass ${pass} sends more than ${mostKindsInAPass} types`);
    if (passHeavies(pass).length > mostHeavyKindsInAPass)
      problems.push(`pass ${pass} brings more than ${mostHeavyKindsInAPass} heavy types`);
    if (pass * passSeconds < valleyStart && (roster.stalkers || roster.bastions))
      problems.push(`pass ${pass} sends stalkers or roof guns before the valley`);
    if (pass * passSeconds === reaperTime() && kindsOf(roster) > 0)
      problems.push(`pass ${pass} sends ships with the first Reaper`);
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
  striker: 26,
  stalker: 64,
  carrier: 54,
  frigate: 60,
} as const;

export type EnemyKind = keyof typeof enemyWidths;

/**
 * How fast each enemy flies its designed path by default, as a multiple of that path's speed.
 * Strikers fly 1.35 times faster, from Edward's iPad tuning run on 2026-12-13.
 * Scouts and carriers are from his Tune run on build 6c6275f (2026-12-30). Stalkers and frigates are what
 * the enemy behavior tool flew at the base speeds he set on build c2f2f3d later that day.
 */
export const defaultSpeeds: Record<EnemyKind, number> = {
  scout: 1.3,
  raider: 1,
  striker: 1.35,
  stalker: 1.95,
  carrier: 0.75,
  frigate: 0.9,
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
