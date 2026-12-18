// The frigate: drops in, patrols the top of the screen and launches salvos of missiles after a
// warning flare, then retreats upward. Shared by the game (src/main.ts) and the enemy behavior tool
// (tools/enemy-behavior). Values are the game's as of build 7d3dafa, with Edward's Tune runs on
// builds 3054a3a and 7d3dafa as the new defaults (agents/log.md, 2026-12-17 and 2026-12-18).
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const frigateRules = {
  /** Hit points. */
  hp: 16,
  /** Seconds one pass lasts at speed 1, entry and retreat included. */
  duration: 12,
  /** Seconds the entry and the retreat each take at speed 1. It holds fire until its entry ends. */
  transition: 1.2,
  /** How far the patrol reaches to either side of the centre line. */
  sweep: 120,
  /** How fast the patrol swings from side to side. */
  pace: 50,
  /** The patrol line, from the top of the playfield. */
  height: 145,
  /** Seconds after the pass begins before its first salvo can start. */
  firstSalvo: 1.2,
  /** Seconds between salvos. */
  interval: 2,
  /** Seconds the launchers flare before the missiles leave. */
  ignition: 0.5,
  /** Missiles in a salvo. */
  missiles: 4,
  /** Degrees between the outermost missiles of a salvo. */
  spread: 70,
  /** Missile speed in pixels per second. */
  missileSpeed: 220,
};
export type FrigateRules = typeof frigateRules;

const centreX = 180;
const paceScale = 120;
// It drops in from 150 px above its patrol line, or from further up when the line is low enough that
// 150 px would leave it in view, so it never pops in or out on screen.
const entryDrop = 150;
const offscreenClearance = 55;
/** Gap between neighbouring launchers, and how far below the hull's centre they sit. */
const launcherSpacing = 10;
export const frigateLauncherDrop = 13;
/** A flare tuned to zero still lasts one frame, so the salvo still launches. */
const shortestFlare = 0.001;

/**
 * Where the frigate is `age` seconds into its pass, already scaled by the speed multiplier.
 * `mirrored` flips it across the centre line, following the carrier wave's side.
 */
export function frigatePosition(age: number, mirrored: boolean, rules: FrigateRules = frigateRules) {
  const t = Math.max(0, Math.min(rules.duration, age));
  const x = centreX + rules.sweep * Math.sin((t * rules.pace) / paceScale);
  const entry = Math.min(1, t / rules.transition);
  const exit = Math.max(0, (t - (rules.duration - rules.transition)) / rules.transition);
  const drop = Math.max(entryDrop, rules.height + offscreenClearance);
  return { x: mirrored ? 2 * centreX - x : x, y: rules.height - drop * (1 - entry + exit * exit) };
}

/** Whether a frigate `seconds` into its pass, unscaled, has finished entering and may fire. */
export const frigateReadyToFire = (seconds: number, rules: FrigateRules = frigateRules) => seconds >= rules.transition;

/** Seconds the launchers flare before a salvo leaves. */
export const frigateFlareSeconds = (rules: FrigateRules = frigateRules) => Math.max(shortestFlare, rules.ignition);

/** Each launcher's offset across the hull, from left to right. */
export function frigateLauncherOffsets(rules: FrigateRules = frigateRules) {
  return Array.from({ length: rules.missiles }, (_, i) => (i - (rules.missiles - 1) / 2) * launcherSpacing);
}

/** The heading of each missile of a salvo aimed along `aim` radians, evenly spread across `spread`. */
export function frigateSalvoAngles(aim: number, rules: FrigateRules = frigateRules) {
  const spread = (rules.spread * Math.PI) / 180;
  return Array.from({ length: rules.missiles }, (_, i) =>
    rules.missiles > 1 ? aim + (i / (rules.missiles - 1) - 0.5) * spread : aim,
  );
}

/** The frigate sliders shown by the enemy behavior tool and the ?tune panel. */
export const frigateParams: SliderParam[] = [
  sliderParam("hp", "Hit points (a cannon bolt deals 1, a missile 3)", "Body", frigateRules.hp, 1, 60, 1),
  sliderParam("duration", "Time on screen", "Flight", frigateRules.duration, 4, 20, 0.5, "s"),
  sliderParam("transition", "Entry and exit time", "Flight", frigateRules.transition, 0.4, 3, 0.1, "s"),
  sliderParam(
    "sweep",
    "Side-to-side reach, either side of the screen's centre",
    "Flight",
    frigateRules.sweep,
    0,
    160,
    5,
    "px",
  ),
  sliderParam("pace", "Patrol pace", "Flight", frigateRules.pace, 20, 200, 5),
  sliderParam("height", "Patrol line, below the top of the screen", "Flight", frigateRules.height, 40, 240, 5, "px"),
  sliderParam("firstSalvo", "First salvo after", "Attack", frigateRules.firstSalvo, 0.2, 5, 0.1, "s"),
  sliderParam("interval", "Time between salvos", "Attack", frigateRules.interval, 0.5, 6, 0.1, "s"),
  sliderParam("ignition", "Warning flare before launch", "Attack", frigateRules.ignition, 0, 1.5, 0.05, "s"),
  sliderParam("missiles", "Missiles in a salvo", "Attack", frigateRules.missiles, 1, 8, 1),
  sliderParam("spread", "Salvo spread, between the outermost missiles", "Attack", frigateRules.spread, 0, 150, 5, "°"),
  sliderParam("missileSpeed", "Missile speed", "Attack", frigateRules.missileSpeed, 60, 400, 10, "px/s"),
];

/** Frigate rules from slider values; the slider keys are the rule names. */
export const frigateRulesFrom = (values: SliderValues): FrigateRules => ({ ...frigateRules, ...values });
