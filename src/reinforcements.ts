// Reinforcements: sent in whenever the sky has been thin for a moment. The pass script (src/encounters.ts)
// spaces enemies out for every pilot alike, so one with strong weapons clears a pass in two seconds and waits
// for the next. Edward, 2026-12-29: "I also feel like the enemy density is too light now ... gaps of 5 seconds
// or 7 seconds where I didn't have any targets or enemies." That day he set a floor for the density, and then,
// after a flight in which the top-ups were all scouts: "I killed 1000 scouts and less than 10 of other enemy
// types. We need much more diversity". So what is sent goes by turns through raiders, strikers, a frigate,
// stalkers and scout flights, and scouts are the smaller share.
import { firstPassWith, flightSetSeconds, reaperArrivals, reaperTime, type ScoutFlight } from "./encounters";
import { passSeconds, route, routeSection, routeSeconds, valleyStart } from "./meridian";
import { pacingRules, type PacingRules } from "./pacing";
import { hangarTimes } from "./patrol-hangar";
import { reaperRules } from "./reaper";
import type { ScoutCourse } from "./scout";

/** The scout flights among them, each moving its own way (src/scout-paths.ts). */
export const reinforcementFlights = {
  file: [{ count: 5, fromRight: false, start: 0, spacing: 0.26, altitude: -15 }],
  pincer: [
    { count: 3, fromRight: false, start: 0, spacing: 0.26, altitude: 0 },
    { count: 3, fromRight: true, start: 0, spacing: 0.26, altitude: -40 },
  ],
  circle: [{ count: 5, fromRight: true, start: 0, spacing: 0.3, altitude: 0, path: "spiral" }],
  station: [{ count: 4, fromRight: false, start: 0, spacing: 0.2, altitude: 0, path: "station" }],
  dip: [{ count: 4, fromRight: true, start: 0, spacing: 0.24, altitude: 0, path: "arch" }],
} satisfies Record<string, ScoutFlight[]>;
export type ReinforcementSet = keyof typeof reinforcementFlights;
export const reinforcementSets = Object.keys(reinforcementFlights) as ReinforcementSet[];
const sets = reinforcementSets;
const isSet = (call: ReserveCall): call is ReinforcementSet => call in reinforcementFlights;

/** What may be sent: a scout flight, or one of the other types, which the scene launches. */
export type ReserveType = "raider" | "strikers" | "frigate" | "stalkers";
export type ReserveCall = ReinforcementSet | ReserveType;

/** What each district sends, in turn. Whatever is not ready, because it is still flying or may not come, is passed over. */
export const reserveTurns: Record<(typeof route)[number]["id"], readonly ReserveCall[]> = {
  // The opening district keeps more scouts: its pilot has the weakest weapons.
  port: ["file", "raider", "dip", "strikers", "circle", "raider", "station", "frigate"],
  yard: ["raider", "strikers", "frigate", "pincer", "raider", "strikers", "circle"],
  valley: ["stalkers", "strikers", "raider", "dip", "stalkers", "frigate", "file"],
  reactor: ["stalkers", "raider", "strikers", "frigate", "station", "raider", "strikers", "stalkers", "circle"],
  crown: ["raider", "stalkers", "strikers", "frigate", "circle", "stalkers", "raider", "strikers", "dip"],
};

/** A type is not sent until the pass that first brings it is over, so the pilot meets it there. */
export const reserveMet = (type: ReserveType, elapsed: number) => {
  const first = firstPassWith(type);
  return first >= 0 && elapsed >= (first + 1) * passSeconds;
};

/** A Reaper's entrance is left alone from this long before it arrives, about the time a flight takes to cross. */
const leadSeconds = 4;
/** A heavy's entrance is left alone for this long after it arrives; a Reaper's, after its cloak falls. */
const entranceSeconds = 2;
/** None is sent this close to the Super Warden: it would only turn and retreat. */
const lastCallSeconds = 7;

/** Whether a flight may set out `elapsed` seconds into the route: not into a heavy's entrance, the valley's descent or the retreat. */
export function mayReinforce(elapsed: number, patrol: boolean): boolean {
  if (elapsed > routeSeconds - lastCallSeconds) return false;
  if (elapsed >= valleyStart && elapsed < reaperTime()) return false;
  if (
    reaperArrivals().some(
      ({ time }) => elapsed > time - leadSeconds && elapsed < time + reaperRules.cloak + entranceSeconds,
    )
  )
    return false;
  return !patrol || elapsed % passSeconds >= hangarTimes.launch + entranceSeconds;
}

/** The opening district is let grow thinner than the rest before it is topped up, by this many ships. */
const openingAllowance = 1;

/** How many ships are enough `elapsed` seconds into the route: fewer than this is a thin sky. */
export const thinSkyAt = (elapsed: number, rules: PacingRules = pacingRules) =>
  Math.max(1, rules.thinSky - (routeSection(elapsed).id === "port" ? openingAllowance : 0));

/** What the scout handler flying one of the sets is told this step. */
export type ReinforcementClock = {
  newWave: boolean;
  waveTime: number;
  lastWaveTime: number;
  roster: ReinforcementSet;
  mirrored: boolean;
  /** The course of the section the flight set out in, which it keeps if a new one begins. */
  course: ScoutCourse;
};

/** A scout flight has left the screen this long after it set out, at scout speed 1, and may be sent again. */
export const flightSeconds = (set: ReinforcementSet) => flightSetSeconds(reinforcementFlights[set]) + 0.3;

type Flight = { age: number; mirrored: boolean; course?: ScoutCourse };

/** Counts how long the sky has been thin, picks what tops it up, and keeps a clock for each scout flight. */
export class Reinforcements {
  private thin = 0;
  private turn = 0;
  private sent = 0;
  private flights = this.waiting();

  private waiting() {
    return Object.fromEntries(sets.map((set) => [set, { age: Infinity, mirrored: false }])) as Record<
      ReinforcementSet,
      Flight
    >;
  }

  reset() {
    this.thin = 0;
    this.turn = 0;
    this.sent = 0;
    this.flights = this.waiting();
  }

  /**
   * Moves on by `seconds` with `ships` enemies on screen. Fewer than `thinSky` ships is a thin sky; when it has
   * been thin for long enough and a top-up is `allowed`, the next of `turns` that is ready is sent: a scout
   * flight on `course`, or another type if `ready` says it may come. Returns what was sent, if anything, and
   * every scout flight's clock: more than one may be in the air.
   */
  step(
    seconds: number,
    ships: number,
    allowed: boolean,
    course: ScoutCourse,
    { thinSky, thinSeconds }: Pick<PacingRules, "thinSky" | "thinSeconds"> = pacingRules,
    turns: readonly ReserveCall[] = sets,
    ready: (type: ReserveType) => boolean = () => false,
    speed = 1,
  ): { sent?: ReserveCall; clocks: ReinforcementClock[] } {
    this.thin = ships >= thinSky ? 0 : this.thin + seconds;
    const free = (call: ReserveCall) =>
      isSet(call) ? this.flights[call].age >= flightSeconds(call) / speed : ready(call);
    const order = turns.map((_, i) => (this.turn + i) % turns.length);
    const at = allowed && this.thin >= thinSeconds ? order.find((i) => free(turns[i])) : undefined;
    const due = at === undefined ? undefined : turns[at];
    const clocks = sets.map((set) => {
      const flight = this.flights[set];
      const lastWaveTime = set === due ? 0 : flight.age;
      // Every other top-up comes from the other side.
      if (set === due) this.flights[set] = { age: 0, mirrored: this.sent % 2 === 1, course };
      else flight.age += seconds;
      const { age, mirrored } = this.flights[set];
      return {
        newWave: set === due,
        waveTime: age,
        lastWaveTime,
        roster: set,
        mirrored,
        course: this.flights[set].course ?? course,
      };
    });
    if (at !== undefined) {
      this.turn = (at + 1) % turns.length;
      this.sent++;
      this.thin = 0;
    }
    return { sent: due, clocks };
  }
}
