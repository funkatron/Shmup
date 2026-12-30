// Strikers: a fast vee of interceptors that weaves down the screen, fires single aimed shots and
// leaves by the foot of the screen at the pace it came down, each squadron weaving the other way first. Shared by the game (src/main.ts)
// and the enemy behavior tool (tools/enemy-behavior). Values are the game's as of build 7d3dafa,
// with Edward's Tune runs on builds 3054a3a and 7d3dafa as the new defaults (agents/log.md,
// 2026-12-17 and 2026-12-18).
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const strikerRules = {
  /** Hit points of each striker. */
  hp: 2,
  /** Ships in a squadron; odd, so the leader flies the centre lane. */
  count: 7,
  /** Seconds, at speed 1, after which a squadron still on screen flies down off it. */
  duration: 10,
  /** How fast a ship moves along its entry and weave. */
  pace: 1.4,
  /** Gap between neighbouring lanes. */
  lane: 40,
  /** How far each lane out from the leader sits above it, making the vee. */
  vee: 22,
  /** The leader's height once the squadron has entered. */
  height: 80,
  /** Width of the side-to-side weave. */
  weave: 15,
  /** How fast the weave swings. */
  weaveRate: 2.3,
  /** How fast the squadron drifts down the screen once entered, in pixels per unit of pace. */
  descent: 60,
  /** Seconds after launch before the first ship's first shot. */
  firstShot: 5,
  /** Extra seconds before each later ship's first shot. */
  stagger: 0.34,
  /** Seconds between a ship's shots. */
  interval: 5,
  /** Shot speed in pixels per second. */
  shotSpeed: 110,
};
export type StrikerRules = typeof strikerRules;

/** Seconds after a strikers pass begins before the first squadron launches. */
export const strikerLaunchDelay = 2;
/** Seconds from one squadron's launch to the next, unless the squadron is still on screen. */
export const strikerMinWaveSeconds = 12;
/** The game's first squadron weaves to the left first; each later one to the other side. */
export const firstStrikerDirection = -1;
/** Shots leave this far below a striker's centre. */
export const strikerMuzzleDrop = 12;
/** Strikers fire only while above this height, so they never fire from beside the fighter. */
export const strikerFireFloor = 380;

const centreX = 180;
const entryProgress = 1.1;
const entryDrop = 190;
const lanePhase = 0.8;
/** How fast a squadron out of time leaves, in pixels per second at speed 1: no dash (Edward, 2026-12-30). */
const leavingRate = 84;
/** A striker is gone once its centre is this far down. */
export const strikerGoneY = 510;

/**
 * Where a striker in `lane` (0 is the leader, negative to the left) is `age` seconds into its
 * squadron's flight, already scaled by the speed multiplier. `direction` is the side it
 * weaves to first: 1 right, -1 left. `entry` grows from 0 to 1 as it enters.
 *
 * It never leaves by the side. Edward, 2026-12-30: strikers should not "speed across the screen when they exit",
 * which had cost him ships.
 */
export function strikerPosition(age: number, lane: number, direction: number, rules: StrikerRules = strikerRules) {
  const progress = age * rules.pace;
  const entry = Math.min(1, progress / entryProgress);
  const weaving = Math.max(0, progress - entryProgress);
  // Out of time, it keeps coming down, or starts to if tuned to hover.
  const overtime = Math.max(0, age - rules.duration) * Math.max(0, leavingRate - rules.descent * rules.pace);
  return {
    x: centreX + lane * rules.lane + direction * rules.weave * Math.sin(weaving * rules.weaveRate + lane * lanePhase),
    y: rules.height - Math.abs(lane) * rules.vee - entryDrop * (1 - entry) + weaving * rules.descent + overtime,
    entry,
  };
}

/** The lane of ship `index` in a squadron: the leader is lane 0, the rest pair off to either side. */
export const strikerLane = (index: number, rules: StrikerRules = strikerRules) => index - (rules.count - 1) / 2;

/** Seconds ship `index` waits after launch before its first shot. */
export const strikerFirstCooldown = (index: number, rules: StrikerRules = strikerRules) =>
  rules.firstShot + index * rules.stagger;

/** Seconds, at speed 1, until the last ship of a squadron is off the foot of the screen. */
export function strikerFlightSeconds(rules: StrikerRules = strikerRules) {
  // The outermost ship sits highest, so it leaves last.
  const lane = strikerLane(0, rules);
  let age = 0;
  while (strikerPosition(age, lane, 1, rules).y < strikerGoneY) age += 0.05;
  return age;
}

/**
 * Seconds from one squadron's launch to the next: 12, or longer when a tuned squadron is still on
 * screen.
 */
export const strikerWaveSeconds = (speed: number, rules: StrikerRules = strikerRules) =>
  Math.max(strikerMinWaveSeconds, strikerFlightSeconds(rules) / speed);

/** The striker sliders shown by the enemy behavior tool and the ?tune panel. */
export const strikerParams: SliderParam[] = [
  sliderParam("hp", "Hit points (a cannon bolt deals 1, a missile 4)", "Body", strikerRules.hp, 1, 20, 1),
  sliderParam("count", "Ships in the squadron", "Body", strikerRules.count, 1, 9, 2),
  sliderParam("duration", "Flies down off the screen after", "Flight", strikerRules.duration, 3, 14, 0.5, "s"),
  sliderParam("pace", "Pace", "Flight", strikerRules.pace, 0.5, 4, 0.1),
  sliderParam("lane", "Gap between neighbouring lanes", "Flight", strikerRules.lane, 10, 60, 2, "px"),
  sliderParam(
    "vee",
    "Depth of the vee: each lane out sits this far above the last",
    "Flight",
    strikerRules.vee,
    0,
    50,
    2,
    "px",
  ),
  sliderParam(
    "height",
    "Leader's height, below the top of the screen",
    "Flight",
    strikerRules.height,
    30,
    240,
    5,
    "px",
  ),
  sliderParam("weave", "Weave reach, either side of its lane", "Flight", strikerRules.weave, 0, 120, 5, "px"),
  sliderParam("weaveRate", "Weave rate", "Flight", strikerRules.weaveRate, 0, 6, 0.1),
  sliderParam("descent", "Drift down the screen", "Flight", strikerRules.descent, 0, 120, 5, "px/s"),
  sliderParam("firstShot", "First shot after", "Attack", strikerRules.firstShot, 0.2, 5, 0.1, "s"),
  sliderParam("stagger", "Delay between ships", "Attack", strikerRules.stagger, 0, 1, 0.02, "s"),
  sliderParam("interval", "Time between shots", "Attack", strikerRules.interval, 0.3, 8, 0.1, "s"),
  sliderParam("shotSpeed", "Shot speed", "Attack", strikerRules.shotSpeed, 60, 500, 10, "px/s"),
];

/** Striker rules from slider values; the slider keys are the rule names. */
export const strikerRulesFrom = (values: SliderValues): StrikerRules => ({ ...strikerRules, ...values });
