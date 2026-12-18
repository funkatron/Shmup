// Strikers: a fast vee of interceptors that weaves down the screen, fires single aimed shots and
// leaves past one side, alternating sides squadron by squadron. Shared by the game (src/main.ts)
// and the enemy behavior tool (tools/enemy-behavior). Values are the game's as of build 7d3dafa,
// with Edward's Tune runs on builds 3054a3a and 7d3dafa as the new defaults (agents/log.md,
// 2026-12-17 and 2026-12-18).
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const strikerRules = {
  /** Hit points of each striker. */
  hp: 2,
  /** Ships in a squadron; odd, so the leader flies the centre lane. */
  count: 9,
  /** Seconds a squadron stays on screen, at speed 1. */
  duration: 6,
  /** How fast a ship moves along its entry and weave. */
  pace: 1.4,
  /** Gap between neighbouring lanes. */
  lane: 40,
  /** How far each lane out from the leader sits above it, making the vee. */
  vee: 36,
  /** The leader's height once the squadron has entered. */
  height: 125,
  /** Width of the side-to-side weave. */
  weave: 30,
  /** How fast the weave swings. */
  weaveRate: 2.5,
  /** How fast the squadron drifts down the screen once entered, in pixels per unit of pace. */
  descent: 60,
  /** Seconds after launch before the first ship's first shot. */
  firstShot: 1,
  /** Extra seconds before each later ship's first shot. */
  stagger: 0.16,
  /** Seconds between a ship's shots. */
  interval: 2,
  /** Shot speed in pixels per second. */
  shotSpeed: 140,
};
export type StrikerRules = typeof strikerRules;

/** Seconds after a strikers pass begins before the first squadron launches. */
export const strikerLaunchDelay = 2;
/** Seconds from one squadron's launch to the next, unless the squadron is still on screen. */
export const strikerMinWaveSeconds = 12;
/** The game's first squadron leaves to the left; each later one leaves to the other side. */
export const firstStrikerDirection = -1;
/** Shots leave this far below a striker's centre. */
export const strikerMuzzleDrop = 12;
/** Strikers fire only while above this height, so they never fire from beside the fighter. */
export const strikerFireFloor = 380;

const centreX = 180;
const entryProgress = 1.1;
const exitSeconds = 0.7;
const entryDrop = 190;
const lanePhase = 0.8;
const exitRight = 390;
const exitLeft = -30;

/**
 * Where a striker in `lane` (0 is the leader, negative to the left) is `age` seconds into its
 * squadron's flight, already scaled by the speed multiplier. `direction` is the side the squadron
 * leaves by: 1 right, -1 left. `entry` grows from 0 to 1 as it enters; `exit` from 0 to 1 as it leaves.
 */
export function strikerPosition(age: number, lane: number, direction: number, rules: StrikerRules = strikerRules) {
  const progress = age * rules.pace;
  const entry = Math.min(1, progress / entryProgress);
  const weaving = Math.max(0, progress - entryProgress);
  const exit = Math.max(0, Math.min(1, (age - (rules.duration - exitSeconds)) / exitSeconds));
  const x = centreX + lane * rules.lane + rules.weave * Math.sin(weaving * rules.weaveRate + lane * lanePhase);
  // Every squadron member exits past the same edge, not just its leading ships.
  const outside = direction > 0 ? exitRight : exitLeft;
  return {
    x: x + (outside - x) * exit,
    y: rules.height - Math.abs(lane) * rules.vee - entryDrop * (1 - entry) + weaving * rules.descent,
    entry,
    exit,
  };
}

/** The lane of ship `index` in a squadron: the leader is lane 0, the rest pair off to either side. */
export const strikerLane = (index: number, rules: StrikerRules = strikerRules) => index - (rules.count - 1) / 2;

/** Seconds ship `index` waits after launch before its first shot. */
export const strikerFirstCooldown = (index: number, rules: StrikerRules = strikerRules) =>
  rules.firstShot + index * rules.stagger;

/**
 * Seconds from one squadron's launch to the next: 12, or longer when a tuned squadron is still on
 * screen. With the shipped values a squadron leaves within 12 s at every tunable speed.
 */
export const strikerWaveSeconds = (speed: number, rules: StrikerRules = strikerRules) =>
  Math.max(strikerMinWaveSeconds, rules.duration / speed);

/** The striker sliders shown by the enemy behavior tool and the ?tune panel. */
export const strikerParams: SliderParam[] = [
  sliderParam("hp", "Hit points (a cannon bolt deals 1, a missile 3)", "Body", strikerRules.hp, 1, 20, 1),
  sliderParam("count", "Ships in the squadron", "Body", strikerRules.count, 1, 9, 2),
  sliderParam("duration", "Time on screen", "Flight", strikerRules.duration, 3, 14, 0.5, "s"),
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
