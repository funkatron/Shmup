// Scouts: small fighters that cross the screen in flights, each flight's leader firing one fan. The
// flights themselves (how many, from which side, when and how high) are in `scoutFlights`
// (src/encounters.ts), and each district bends their path (src/meridian.ts). Shared by the game
// (src/main.ts) and the enemy behavior tool (tools/enemy-behavior). Values are the game's as of
// build 7d3dafa, with Edward's Tune runs on builds 3054a3a and 7d3dafa as the new defaults
// (agents/log.md, 2026-12-17 and 2026-12-18).
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const scoutRules = {
  /** Crossing speed in pixels per second at speed 1, for a flight entering from the left. */
  rateLeft: 160,
  /** Crossing speed in pixels per second at speed 1, for a flight entering from the right. */
  rateRight: 170,
  /** Seconds after the leader enters before it fires its fan. */
  fanDelay: 4,
  /** Shots in the leader's fan. */
  fanShots: 0,
  /** Degrees between the outermost shots of the fan. */
  fanSpread: 25,
  /** Shot speed in pixels per second. */
  shotSpeed: 100,
  /** The leader holds its fan when the fighter is closer than this, to leave room to escape. */
  safe: 150,
};
export type ScoutRules = typeof scoutRules;

/** How a district bends the scouts' path. */
export type ScoutCourse = { bend: number; arcs: number; depth: number };

const fieldWidth = 360;
/** How far along its crossing a scout starts, just past the edge it enters from. */
export const scoutEntryProgress = -16;
/** How far along its crossing a scout has left the screen on the far side. */
export const scoutExitProgress = 376;
/** How much of its district's depth moves a crossing up. */
const depthShare = 0.5;
/** The top third of the screen: no scout comes in from below it (Edward, 2026-12-30). */
export const scoutEntryFloor = 160;
/** Each side's path: the line it crosses on and how far a bend moves it up or down. */
const leftLine = 104;
const leftSwing = 42;
const rightLine = 134;
const rightSwing = -24;

/** How far along its crossing a scout is `age` seconds after entering, already scaled by speed. */
export const scoutProgress = (age: number, fromRight: boolean, rules: ScoutRules = scoutRules) =>
  scoutEntryProgress + (fromRight ? rules.rateRight : rules.rateLeft) * age;

/** Whether a scout this far along is on screen. */
export const scoutOnScreen = (progress: number) => progress <= scoutExitProgress;

/**
 * Where a scout `progress` pixels along its crossing is, before the game mirrors the pass.
 * `altitude` is the flight's own offset from the district's depth.
 */
export function scoutPosition(progress: number, fromRight: boolean, course: ScoutCourse, altitude = 0) {
  const arc = course.bend * Math.sin((course.arcs * Math.PI * progress) / 360);
  return {
    x: fromRight ? fieldWidth - progress : progress,
    y: course.depth * depthShare + altitude + (fromRight ? rightLine + rightSwing * arc : leftLine + leftSwing * arc),
  };
}

/** The heading of each shot of the leader's fan aimed along `aim` radians. */
export function scoutFanAngles(aim: number, rules: ScoutRules = scoutRules) {
  const spread = (rules.fanSpread * Math.PI) / 180;
  return Array.from({ length: rules.fanShots }, (_, i) =>
    rules.fanShots > 1 ? aim + (i / (rules.fanShots - 1) - 0.5) * spread : aim,
  );
}

/** The scout sliders shown by the enemy behavior tool and the ?tune panel. */
export const scoutParams: SliderParam[] = [
  sliderParam("rateLeft", "Base speed from the left", "Flight", scoutRules.rateLeft, 40, 260, 2, "px/s"),
  sliderParam("rateRight", "Base speed from the right", "Flight", scoutRules.rateRight, 40, 260, 2, "px/s"),
  sliderParam("fanDelay", "Leader fires after", "Attack", scoutRules.fanDelay, 0.2, 4, 0.1, "s"),
  sliderParam("fanShots", "Shots in the fan", "Attack", scoutRules.fanShots, 0, 9, 1),
  sliderParam("fanSpread", "Fan spread, between the outermost shots", "Attack", scoutRules.fanSpread, 0, 120, 1, "°"),
  sliderParam("shotSpeed", "Shot speed", "Attack", scoutRules.shotSpeed, 60, 400, 10, "px/s"),
  sliderParam(
    "safe",
    "Holds fire when the fighter is closer than (centre to centre)",
    "Attack",
    scoutRules.safe,
    0,
    200,
    5,
    "px",
  ),
];

/** Scout rules from slider values; the slider keys are the rule names. */
export const scoutRulesFrom = (values: SliderValues): ScoutRules => ({ ...scoutRules, ...values });
