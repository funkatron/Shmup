// Reinforcements: a small scout flight sent in whenever the sky has been empty for a moment. The pass script
// (src/encounters.ts) spaces enemies out for every pilot alike, so one with strong weapons clears a pass in
// two seconds and waits for the next. Edward, 2026-12-29: "I also feel like the enemy density is too light
// now ... gaps of 5 seconds or 7 seconds where I didn't have any targets or enemies." A pilot who still has
// something to shoot at never sees them, so they add nothing to a crowd.
import { reaperArrivals, reaperTime, type ScoutFlight } from "./encounters";
import { passSeconds, routeSeconds, valleyStart } from "./meridian";
import { pacingRules, type PacingRules } from "./pacing";
import { hangarTimes } from "./patrol-hangar";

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
const sets = Object.keys(reinforcementFlights) as ReinforcementSet[];

/** A heavy's entrance is left alone from this long before it arrives, and for this long after. */
const entranceSeconds = 2;
/** None is sent this close to the Super Warden: it would only turn and retreat. */
const lastCallSeconds = 7;

/** Whether a flight may set out `elapsed` seconds into the route: not into a heavy's entrance, the valley's descent or the retreat. */
export function mayReinforce(elapsed: number, patrol: boolean): boolean {
  if (elapsed > routeSeconds - lastCallSeconds) return false;
  if (elapsed >= valleyStart && elapsed < reaperTime()) return false;
  if (reaperArrivals().some(({ time }) => Math.abs(elapsed - time) < entranceSeconds)) return false;
  return !patrol || elapsed % passSeconds >= hangarTimes.launch + entranceSeconds;
}

/** What the scout handler flying the reinforcements is told this step. */
export type ReinforcementClock = {
  newWave: boolean;
  waveTime: number;
  lastWaveTime: number;
  roster: ReinforcementSet;
  mirrored: boolean;
};

/** Counts how long the sky has been empty, and keeps the clock of the flight last sent. */
export class Reinforcements {
  private quiet = 0;
  private sent = 0;
  /** Seconds since the last flight set out; none has at first. */
  private age = Infinity;

  reset() {
    this.quiet = 0;
    this.sent = 0;
    this.age = Infinity;
  }

  /** Moves on by `seconds` with `ships` enemies on screen, sending a flight if one is due and `allowed`. */
  step(seconds: number, ships: number, allowed: boolean, rules: PacingRules = pacingRules): ReinforcementClock {
    this.quiet = ships > 0 ? 0 : this.quiet + seconds;
    const lastWaveTime = this.age;
    const newWave = allowed && this.quiet >= rules.quietSeconds;
    if (newWave) {
      this.sent++;
      this.quiet = 0;
      this.age = 0;
    } else this.age += seconds;
    const flight = Math.max(0, this.sent - 1);
    return {
      newWave,
      waveTime: this.age,
      lastWaveTime: newWave ? 0 : lastWaveTime,
      roster: sets[flight % sets.length],
      // Each whole turn through the flights comes from the other side.
      mirrored: Math.floor(flight / sets.length) % 2 === 1,
    };
  }
}
