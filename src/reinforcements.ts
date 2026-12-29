// Reinforcements: a small scout flight sent in whenever the sky has been thin for a moment. The pass script
// (src/encounters.ts) spaces enemies out for every pilot alike, so one with strong weapons clears a pass in
// two seconds and waits for the next. Edward, 2026-12-29: "I also feel like the enemy density is too light
// now ... gaps of 5 seconds or 7 seconds where I didn't have any targets or enemies." That day he also set
// a floor for the density, three quarters of the day before's, so they top up a thin sky rather than wait for an
// empty one. A pilot with plenty to shoot at never sees them, so they add nothing to a crowd.
import { reaperArrivals, reaperTime, type ScoutFlight } from "./encounters";
import { passSeconds, routeSection, routeSeconds, valleyStart } from "./meridian";
import { pacingRules, type PacingRules } from "./pacing";
import { hangarTimes } from "./patrol-hangar";
import type { ScoutCourse } from "./scout";

/** The flights sent, in turn, so two in a row never look alike. */
export const reinforcementFlights = {
  file: [{ count: 5, fromRight: false, start: 0, spacing: 0.26, altitude: -30 }],
  pincer: [
    { count: 3, fromRight: false, start: 0, spacing: 0.26, altitude: 0 },
    { count: 3, fromRight: true, start: 0, spacing: 0.26, altitude: -90 },
  ],
  stacked: [
    { count: 3, fromRight: true, start: 0, spacing: 0.3, altitude: -40 },
    { count: 3, fromRight: true, start: 0.7, spacing: 0.3, altitude: -110 },
  ],
} satisfies Record<string, ScoutFlight[]>;
export type ReinforcementSet = keyof typeof reinforcementFlights;
export const reinforcementSets = Object.keys(reinforcementFlights) as ReinforcementSet[];
const sets = reinforcementSets;

/** A Reaper's entrance is left alone from this long before it arrives, about the time a flight takes to cross. */
const leadSeconds = 4;
/** A heavy's entrance is left alone for this long after it arrives. */
const entranceSeconds = 2;
/** None is sent this close to the Super Warden: it would only turn and retreat. */
const lastCallSeconds = 7;

/** Whether a flight may set out `elapsed` seconds into the route: not into a heavy's entrance, the valley's descent or the retreat. */
export function mayReinforce(elapsed: number, patrol: boolean): boolean {
  if (elapsed > routeSeconds - lastCallSeconds) return false;
  if (elapsed >= valleyStart && elapsed < reaperTime()) return false;
  if (reaperArrivals().some(({ time }) => elapsed > time - leadSeconds && elapsed < time + entranceSeconds))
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

/** A flight has crossed the screen this long after it set out, and its scouts may be sent again. */
export const flightSeconds = 5;

type Flight = { age: number; mirrored: boolean; course?: ScoutCourse };

/** Counts how long the sky has been thin, and keeps a clock for each of the flights that top it up. */
export class Reinforcements {
  private thin = 0;
  private sent = 0;
  private flights = this.waiting();

  private waiting(): Record<ReinforcementSet, Flight> {
    const waiting = () => ({ age: Infinity, mirrored: false });
    return { file: waiting(), pincer: waiting(), stacked: waiting() };
  }

  reset() {
    this.thin = 0;
    this.sent = 0;
    this.flights = this.waiting();
  }

  /**
   * Moves on by `seconds` with `ships` enemies on screen, sending the next flight on `course` if one is due and
   * `allowed`. Fewer than `thinSky` ships is a thin sky. Returns every set's clock: more than one may be in the air.
   */
  step(
    seconds: number,
    ships: number,
    allowed: boolean,
    course: ScoutCourse,
    { thinSky, quietSeconds }: Pick<PacingRules, "thinSky" | "quietSeconds"> = pacingRules,
  ): ReinforcementClock[] {
    this.thin = ships >= thinSky ? 0 : this.thin + seconds;
    // The next in turn, or whichever has finished crossing.
    const turn = sets.map((_, i) => sets[(this.sent + i) % sets.length]);
    const next = turn.find((set) => this.flights[set].age >= flightSeconds);
    const due = allowed && this.thin >= quietSeconds ? next : undefined;
    const clocks = sets.map((set) => {
      const flight = this.flights[set];
      const lastWaveTime = set === due ? 0 : flight.age;
      if (set === due) {
        // Each whole turn through the flights comes from the other side.
        const mirrored = Math.floor(this.sent / sets.length) % 2 === 1;
        this.flights[set] = { age: 0, mirrored, course };
      } else flight.age += seconds;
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
    if (due) {
      this.sent++;
      this.thin = 0;
    }
    return clocks;
  }
}
