// The carrier: crosses the screen once each pass without firing, and drops a weapon chip when
// destroyed. Shared by the game (src/main.ts) and the enemy behavior tool (tools/enemy-behavior).
// Values are the game's as of build d6daa8d.
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const carrierRules = {
  /** Hit points. Every weapon deals at least 1, so at 1 any hit destroys it. */
  hp: 1,
  /** Crossing speed in pixels per second at speed 1. */
  rate: 76,
  /** Height of its crossing, from the top of the playfield. */
  height: 210,
};
export type CarrierRules = typeof carrierRules;

const fieldWidth = 360;
/** How far past the edge the carrier starts, beyond half its drawn width, so it enters unseen. */
const entryMargin = 2;

/** Where a carrier `width` pixels wide starts, just past the right edge. */
export const carrierEntryX = (width: number) => fieldWidth + width / 2 + entryMargin;

/**
 * Where the carrier is `age` seconds into its crossing, already scaled by the speed multiplier,
 * entering from the right. The game mirrors it to enter from the left on alternate passes.
 */
export const carrierX = (age: number, width: number, rules: CarrierRules = carrierRules) =>
  carrierEntryX(width) - rules.rate * age;

/** The carrier sliders shown by the enemy behavior tool and the ?tune panel. */
export const carrierParams: SliderParam[] = [
  sliderParam("hp", "Hit points (a cannon bolt deals 1, a missile 3)", "Body", carrierRules.hp, 1, 20, 1),
  // Each pass restarts the carrier, so even the slowest, widest carrier Tune allows (×0.75, 96 px)
  // must cross in one 10 s pass: 62 px/s × 0.75 × 10 s = 465 px, past the 458 px it needs.
  sliderParam("rate", "Base speed", "Flight", carrierRules.rate, 62, 240, 2, "px/s"),
  sliderParam("height", "Crossing line, below the top of the screen", "Flight", carrierRules.height, 40, 400, 5, "px"),
];

/** Carrier rules from slider values; the slider keys are the rule names. */
export const carrierRulesFrom = (values: SliderValues): CarrierRules => ({ ...carrierRules, ...values });
