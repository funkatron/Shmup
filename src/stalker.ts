// Stalkers: valley hunters that rise from the street, hold beside the fighter and fire tight fans.
// Shared by the game (src/main.ts) and the enemy behavior tool (tools/enemy-behavior), so both fly
// the same path from the same numbers. Values are the game's as of build 7d3dafa, with Edward's
// Tune runs on builds 3054a3a and 7d3dafa as the new defaults (agents/log.md, 2026-12-17 and
// 2026-12-18).
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const stalkerRules = {
  /** Hit points of each stalker. */
  hp: 12,
  /** Stalkers in a wave. */
  count: 3,
  /** Seconds each stalker stays on screen, rise and exit included. */
  duration: 8,
  /** Seconds a stalker takes to rise from the street to full size. */
  approach: 2,
  /** How far a risen stalker sits beyond its inner 15 px from the centre line. */
  spread: 85,
  /** Width of the side-to-side weave once risen. */
  weave: 40,
  /** Vertical gap between stalkers in a wave. */
  stack: 60,
  /** Seconds after rising before the first stalker's first fan. */
  firstShot: 0.3,
  /** Extra seconds before each later stalker's first fan. */
  stagger: 0.5,
  /** Seconds between fans. */
  interval: 3,
  /** Shots in a fan. */
  shots: 3,
  /** Degrees between the outermost shots of a fan. */
  fanSpread: 15,
  /** Shot speed in pixels per second. */
  shotSpeed: 220,
};
export type StalkerRules = typeof stalkerRules;

/** Each stalker in a wave arrives this many seconds after the one before. */
export const stalkerEntryGap = 0.5;
/** Seconds from one wave to the next, unless the wave is still on screen. */
export const stalkerMinWaveSeconds = 12;

/**
 * Seconds from one wave to the next: 12, or longer when the last stalker of a wave would still be
 * flying, so a tuned "Time on screen" is never cut short by the next wave. With the shipped
 * values the last stalker leaves within 12 s at every tunable speed, so the waves keep their pace.
 */
export const stalkerWaveSeconds = (speed: number, rules: StalkerRules = stalkerRules) =>
  Math.max(stalkerMinWaveSeconds, (rules.count - 1) * stalkerEntryGap + rules.duration / speed);
/** The game counts its first stalker wave as wave 1 and mirrors the formation on each wave after it. */
export const firstStalkerWave = 1;
/** A stalker starts this small, as a share of its full width, while still down in the street. */
export const stalkerStartScale = 0.16;
/** Fan shots leave this far below a stalker's centre. */
export const stalkerMuzzleDrop = 12;

const centreX = 180;
const innerOffset = 15;
const exitSeconds = 0.65;
const exitThrow = 200;
const topY = 70;
const riseDrop = 55;
const bobHeight = 12;

/**
 * Where stalker `index` of wave `wave` is, `seconds` after its wave began, at speed multiplier
 * `speed`. `age` is its own flight time; `z` grows from 0 in the street to 1 when risen; `exit`
 * grows from 0 to 1 as it leaves; `side` is 1 on the right and -1 on the left.
 */
export function stalkerPosition(
  seconds: number,
  index: number,
  wave: number,
  speed: number,
  rules: StalkerRules = stalkerRules,
) {
  const age = (seconds - index * stalkerEntryGap) * speed;
  const z = Math.min(1, age / rules.approach) ** 2;
  const side = (index + wave) % 2 ? 1 : -1;
  const risen = Math.max(0, age - rules.approach);
  const exit = Math.max(0, (age - (rules.duration - exitSeconds)) / exitSeconds);
  return {
    x: centreX + side * (innerOffset + rules.spread * z) + rules.weave * Math.sin(risen * 2) + side * exit * exitThrow,
    y: topY + index * rules.stack + riseDrop * z + bobHeight * Math.sin(risen * 3),
    z,
    exit,
    side,
    age,
  };
}

/** Seconds stalker `index` waits after rising before its first fan. */
export const stalkerFirstCooldown = (index: number, rules: StalkerRules = stalkerRules) =>
  rules.firstShot + index * rules.stagger;

/** The heading of each shot in a fan aimed along `aim` radians, evenly spread across `fanSpread`. */
export function stalkerFanAngles(aim: number, rules: StalkerRules = stalkerRules) {
  const spread = (rules.fanSpread * Math.PI) / 180;
  return Array.from({ length: rules.shots }, (_, i) =>
    rules.shots > 1 ? aim + (i / (rules.shots - 1) - 0.5) * spread : aim,
  );
}

/** The stalker sliders shown by the enemy behavior tool and the ?tune panel. */
export const stalkerParams: SliderParam[] = [
  sliderParam("hp", "Hit points (a cannon bolt deals 1, a missile 3)", "Body", stalkerRules.hp, 1, 20, 1),
  sliderParam("count", "Stalkers in a wave", "Body", stalkerRules.count, 1, 5, 1),
  sliderParam("duration", "Time on screen", "Flight", stalkerRules.duration, 4, 16, 0.5, "s"),
  sliderParam("approach", "Time rising from the street", "Flight", stalkerRules.approach, 0.3, 4, 0.1, "s"),
  sliderParam(
    "spread",
    "Distance out from the screen's centre, beyond the first 15 px",
    "Flight",
    stalkerRules.spread,
    20,
    150,
    5,
    "px",
  ),
  sliderParam("weave", "Weave reach, either side of its place", "Flight", stalkerRules.weave, 0, 80, 5, "px"),
  sliderParam("stack", "Vertical gap between stalkers", "Flight", stalkerRules.stack, 0, 80, 5, "px"),
  sliderParam("firstShot", "First fan after rising", "Attack", stalkerRules.firstShot, 0, 3, 0.1, "s"),
  sliderParam("stagger", "Delay between stalkers", "Attack", stalkerRules.stagger, 0, 1.5, 0.05, "s"),
  sliderParam("interval", "Time between fans", "Attack", stalkerRules.interval, 0.3, 6, 0.1, "s"),
  sliderParam("shots", "Shots in a fan", "Attack", stalkerRules.shots, 1, 9, 1),
  sliderParam("fanSpread", "Fan spread, between the outermost shots", "Attack", stalkerRules.fanSpread, 0, 120, 1, "°"),
  sliderParam("shotSpeed", "Shot speed", "Attack", stalkerRules.shotSpeed, 60, 500, 10, "px/s"),
];

/** Stalker rules from slider values; the slider keys are the rule names. */
export const stalkerRulesFrom = (values: SliderValues): StalkerRules => ({ ...stalkerRules, ...values });
