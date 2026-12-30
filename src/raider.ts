// The raider: weaves down the middle of the screen firing fast aimed shots, then retreats upward.
// One flies each loop while the roster includes it. Shared by the game (src/main.ts) and the enemy
// behavior tool (tools/enemy-behavior). Values are the game's as of build 7d3dafa, with Edward's
// Tune runs on builds 3054a3a and 7d3dafa as the new defaults (agents/log.md, 2026-12-17 and
// 2026-12-18).
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const raiderRules = {
  /** Hit points. */
  hp: 12,
  /** Seconds one raider's loop lasts at speed 1, retreat included. */
  duration: 10,
  /** How far the weave reaches to either side of the centre line. */
  sweep: 120,
  /** How fast the weave and dive swing. */
  pace: 1.3,
  /** The highest point of its dive, from the top of the playfield. */
  top: 30,
  /** How far down the screen its dive reaches below the top. */
  dive: 200,
  /** Seconds after the loop begins before its first shot. */
  firstShot: 4,
  /** Seconds between shots. */
  interval: 4,
  /** Shots each time it fires. */
  shots: 1,
  /** Degrees between the outermost shots when it fires more than one. */
  spread: 0,
  /** Shot speed in pixels per second. */
  shotSpeed: 130,
};
export type RaiderRules = typeof raiderRules;

/** Seconds a raider takes to drop in from above the playfield; it holds fire until then. */
export const raiderEntrySeconds = 0.65;

const centreX = 180;
const sweepRate = 0.75;
const diveRate = 0.9;
const entryDrop = 140;
const retreatSeconds = 1.2;
const retreatY = -55;

/**
 * Where a raider is `age` seconds into its loop, already scaled by the speed multiplier.
 * `mirrored` flips it across the centre line, following the carrier wave's side.
 */
export function raiderPosition(age: number, mirrored: boolean, rules: RaiderRules = raiderRules) {
  const phase = age * rules.pace;
  const x = centreX + rules.sweep * Math.sin(phase * sweepRate);
  const retreat = Math.max(0, Math.min(1, (age - (rules.duration - retreatSeconds)) / retreatSeconds));
  const patrolY =
    rules.top +
    rules.dive * (0.5 - 0.5 * Math.cos(phase * diveRate)) -
    entryDrop * (1 - Math.min(1, age / raiderEntrySeconds));
  return { x: mirrored ? 2 * centreX - x : x, y: patrolY + (retreatY - patrolY) * retreat * retreat };
}

/** The heading of each shot of one volley aimed along `aim` radians, evenly spread across `spread`. */
export function raiderShotAngles(aim: number, rules: RaiderRules = raiderRules) {
  const spread = (rules.spread * Math.PI) / 180;
  return Array.from({ length: rules.shots }, (_, i) =>
    rules.shots > 1 ? aim + (i / (rules.shots - 1) - 0.5) * spread : aim,
  );
}

/** The raider sliders shown by the enemy behavior tool and the ?tune panel. */
export const raiderParams: SliderParam[] = [
  sliderParam("hp", "Hit points (a cannon bolt deals 1, a missile 4)", "Body", raiderRules.hp, 1, 20, 1),
  sliderParam("duration", "Time on screen", "Flight", raiderRules.duration, 3, 15, 0.5, "s"),
  sliderParam(
    "sweep",
    "Side-to-side reach, either side of the screen's centre",
    "Flight",
    raiderRules.sweep,
    0,
    160,
    5,
    "px",
  ),
  sliderParam("pace", "Weave pace", "Flight", raiderRules.pace, 0.5, 4, 0.1),
  sliderParam(
    "top",
    "Highest point of the dive, below the top of the screen",
    "Flight",
    raiderRules.top,
    20,
    200,
    5,
    "px",
  ),
  sliderParam("dive", "Dive depth, below its highest point", "Flight", raiderRules.dive, 0, 320, 10, "px"),
  sliderParam("firstShot", "First shot after", "Attack", raiderRules.firstShot, 0.2, 4, 0.1, "s"),
  sliderParam("interval", "Time between shots", "Attack", raiderRules.interval, 0.2, 4, 0.01, "s"),
  sliderParam("shots", "Shots each time", "Attack", raiderRules.shots, 1, 7, 1),
  sliderParam("spread", "Fan spread, between the outermost shots", "Attack", raiderRules.spread, 0, 90, 1, "°"),
  sliderParam("shotSpeed", "Shot speed", "Attack", raiderRules.shotSpeed, 60, 500, 10, "px/s"),
];

/** Raider rules from slider values; the slider keys are the rule names. */
export const raiderRulesFrom = (values: SliderValues): RaiderRules => ({ ...raiderRules, ...values });
