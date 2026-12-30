// The Warden patrol: a mid-boss that sweeps in a figure of eight and fires wide fans, faster as it
// takes damage. Shared by the game (src/main.ts) and the enemy behavior tool (tools/enemy-
// behavior). Values are the game's as of build 7d3dafa, with Edward's Tune runs on builds 3054a3a
// and 7d3dafa as the new defaults (agents/log.md, 2026-12-17 and 2026-12-18).
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const patrolRules = {
  /** Hit points: 50 at first, 100 from 2026-12-15, and half as many again since 2026-12-26 (Edward; agents/log.md). */
  hp: 300,
  /** How far the figure of eight reaches to each side of the middle, in pixels. */
  sweep: 108,
  /** How far it reaches above and below its patrol height, in pixels. */
  bob: 80,
  /** Height of the middle of the figure of eight, in pixels from the top. */
  height: 105,
  /** How fast it flies the figure of eight. */
  pace: 170,
  /** Extra speed at no hit points left, in percent; it grows evenly as the Warden takes damage. */
  rage: 25,
  /** Seconds after it appears before its first fan, counted faster as it rages. */
  firstShot: 2,
  /** Seconds between fans, counted faster as it rages. */
  interval: 2.01,
  /** Shots in a fan. */
  shots: 2,
  /** Degrees between the outermost shots of a fan. */
  fanSpread: 60,
  /** Shot speed in pixels per second. */
  shotSpeed: 220,
  /** Other enemies keep at least this far from its centre, in pixels; its hull is 120 px wide (issue #57). */
  fearRadius: 100,
  /** Other enemies nearer its centre than this hold their fire, in pixels. */
  holdFireRadius: 200,
  /** Seconds the others take to start and stop keeping away as it arrives and leaves. */
  fearEase: 0.5,
};
export type PatrolRules = typeof patrolRules;

/** The patrol's clock, its place on the figure of eight, and the time left before its next fan. */
export type PatrolState = { age: number; phase: number; cooldown: number };

/** Seconds the Warden takes to climb out of its hangar onto its patrol; it holds fire until then. */
export const patrolEntrySeconds = 1.5;
/** Where it lifts off when nothing says otherwise, as in the enemy behavior tool: about where its hangar's doors are. */
export const patrolLaunch = { x: 180, y: 118 };
/** Its size in the hangar, as a share of its full size: it is still far below. */
const launchScale = 0.52;
/** How brightly it shows in the hangar's shadow, as a share of its full colours. */
const shadowedLight = 0.3;
/** The hull shows cracks at or below this share of its hit points: 36 of 150. */
const crackedShare = 0.24;
/** Its fans leave the hull this share of the drawn hull's height below its middle. */
export const patrolMuzzleShare = 0.3;

/** A Warden that has just appeared. */
export const newPatrolState = (rules: PatrolRules = patrolRules): PatrolState => ({
  age: 0,
  phase: 0,
  cooldown: rules.firstShot,
});

/** What its remaining hit points mean for its health bar, pace and hull. */
export function patrolCondition(hp: number, rules: PatrolRules = patrolRules) {
  const health = Math.min(1, Math.max(0, hp / rules.hp));
  return { health, pace: 1 + (1 - health) * (rules.rage / 100), cracked: hp <= rules.hp * crackedShare };
}

/** How far the Warden has climbed `age` seconds after it lifted off, from 0 in the hangar to 1 on its patrol, easing at both ends. */
function climbed(age: number) {
  const share = Math.min(1, Math.max(0, age / patrolEntrySeconds));
  return share * share * (3 - 2 * share);
}

/** Its size `age` seconds after it lifted off, as a share of its full size. */
export const patrolRise = (age: number) => launchScale + (1 - launchScale) * climbed(age);

/** How lit it is `age` seconds after it lifted off: in shadow in the hangar, in full colour before its climb ends. */
export const patrolLight = (age: number) => shadowedLight + (1 - shadowedLight) * Math.min(1, climbed(age) * 1.5);

/** The tint that shows a sprite at `light` of its full colours, from 0 to 1. */
export const lightTint = (light: number) => Math.round(255 * light) * 0x010101;

/** Where the Warden is at `phase` along its figure of eight, `age` seconds after it lifted off from `launch`. */
export function patrolPosition(phase: number, age: number, rules: PatrolRules = patrolRules, launch = patrolLaunch) {
  const x = 180 + rules.sweep * Math.sin(phase / 120);
  const y = rules.height + rules.bob * Math.sin(phase / 60);
  const share = climbed(age);
  if (share === 1) return { x, y };
  return { x: launch.x + (x - launch.x) * share, y: launch.y + (y - launch.y) * share };
}

/** The heading of each shot of a fan aimed along `aim` radians. */
export function patrolFanAngles(aim: number, rules: PatrolRules = patrolRules) {
  const last = rules.shots - 1;
  return Array.from({ length: rules.shots }, (_, i) =>
    last > 0 ? aim + ((i / last - 0.5) * rules.fanSpread * Math.PI) / 180 : aim,
  );
}

/** Where the Warden moved to in one step, and the headings of any fan it fired from `muzzleDrop` below that. */
export type PatrolStep = { x: number; y: number; fan?: number[] };

/**
 * Advances the patrol by `seconds` with `health` (0 to 1) of its hit points left: flies on along
 * the figure of eight and, once it has climbed to it from `launch`, fires a fan at the fighter when its timer runs out.
 */
export function stepPatrol(
  state: PatrolState,
  seconds: number,
  health: number,
  ship: { x: number; y: number },
  muzzleDrop: number,
  rules: PatrolRules = patrolRules,
  launch = patrolLaunch,
): PatrolStep {
  const boost = 1 + (1 - health) * (rules.rage / 100);
  state.age += seconds;
  state.phase += seconds * rules.pace * boost;
  const { x, y } = patrolPosition(state.phase, state.age, rules, launch);
  state.cooldown -= seconds * boost;
  if (state.age < patrolEntrySeconds || state.cooldown > 0) return { x, y };
  state.cooldown = rules.interval;
  const muzzleY = y + muzzleDrop;
  return { x, y, fan: patrolFanAngles(Math.atan2(ship.y - muzzleY, ship.x - x), rules) };
}

/** The Warden patrol sliders shown by the enemy behavior tool and the ?tune panel. */
export const patrolParams: SliderParam[] = [
  sliderParam("hp", "Hit points", "Body", patrolRules.hp, 10, 300, 5),
  sliderParam(
    "sweep",
    "Side-to-side reach, either side of the screen's centre",
    "Flight",
    patrolRules.sweep,
    0,
    160,
    4,
    "px",
  ),
  sliderParam("bob", "Up-and-down reach, above and below its patrol line", "Flight", patrolRules.bob, 0, 120, 5, "px"),
  sliderParam(
    "height",
    "Patrol line (middle of its figure of eight), below the top of the screen",
    "Flight",
    patrolRules.height,
    60,
    260,
    5,
    "px",
  ),
  sliderParam("pace", "Patrol pace", "Flight", patrolRules.pace, 20, 200, 5),
  sliderParam("rage", "Extra speed when nearly destroyed", "Flight", patrolRules.rage, 0, 200, 5, "%"),
  sliderParam("firstShot", "First fan after", "Attack", patrolRules.firstShot, 0.3, 5, 0.1, "s"),
  sliderParam("interval", "Time between fans", "Attack", patrolRules.interval, 0.3, 5, 0.01, "s"),
  sliderParam("shots", "Shots in a fan", "Attack", patrolRules.shots, 1, 13, 1),
  sliderParam("fanSpread", "Fan spread, between the outermost shots", "Attack", patrolRules.fanSpread, 0, 180, 5, "°"),
  sliderParam("shotSpeed", "Shot speed", "Attack", patrolRules.shotSpeed, 60, 500, 10, "px/s"),
  sliderParam("fearRadius", "Others keep this far from its centre", "Fear", patrolRules.fearRadius, 0, 240, 5, "px"),
  sliderParam(
    "holdFireRadius",
    "Others hold fire nearer its centre than",
    "Fear",
    patrolRules.holdFireRadius,
    0,
    300,
    5,
    "px",
  ),
  sliderParam("fearEase", "Time to start and stop keeping away", "Fear", patrolRules.fearEase, 0, 2, 0.05, "s"),
];

/** Warden patrol rules from slider values; the slider keys are the rule names. */
export const patrolRulesFrom = (values: SliderValues): PatrolRules => ({ ...patrolRules, ...values });
