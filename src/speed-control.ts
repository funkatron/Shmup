// The fighter's speed: three gears on one button. The low and high speeds are in src/fighter-tuning.ts;
// the button and key are in src/actions.ts.
import { fighterRules } from "./fighter-tuning";
import { flightSpeed } from "./steering";

const gearCount = 3;
/** The gear a flight starts in: the fighter's own speed. Gears count from 0, the low one. */
export const middleGear = 1;

/** The gear after `gear`. One button changes them, so the high gear is followed by the low one. */
export const nextGear = (gear: number) => (gear + 1) % gearCount;

/** The gear as a level, from 1 up: how many chevrons stand for it (Edward, 2026-12-25). */
export const gearLevel = (gear: number) => gear + 1;

/** The arcade display's line after a gear change. */
export const gearNotice = (gear: number) => `SPEED ${">".repeat(gearLevel(gear))}`;

/** The fighter's speed at full deflection in `gear`, in playfield pixels per second. */
export const fighterSpeed = (gear: number, rules = fighterRules): number =>
  [rules.gearLow, flightSpeed, rules.gearHigh][gear];
