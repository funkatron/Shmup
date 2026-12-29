// Cruise missiles: the missiles of a curtain, which fly straight and can be shot down (issue #204).
// Edward, 2026-12-28: "The curtains of missiles that come down, I think those need to be destructible
// with normal cannon shots and beam weapons ... more like cruise missiles", and "kind of like Life
// Force, where you have to shoot through walls." His choices the same day: three cannon hits each,
// the curtain keeps its gap, and the fighter's homing missiles lock on to them.
import { playfieldHeight, playfieldWidth } from "./resolution";

export const cruiseRules = {
  /** Cannon bolts one takes: a bolt deals 1, a missile 3 and a drone beam 2. */
  hp: 3,
  /** Points for shooting one down. */
  score: 50,
};

/** The texture a cruise missile is drawn with; it flashes to the same key with "-flash" when hit. */
export const cruiseHull = "cruise-missile";

/** The drawn body without its wings, from the sprite's centre, and how far a wing tip reaches (src/cruise-art.ts). */
export const cruiseBody = { halfWidth: 3, halfHeight: 16 };
export const cruiseSpan = 12;

/** What a shot must touch, centred on the sprite: all of it, wings included. */
export const cruiseHit = { halfWidth: cruiseSpan, halfHeight: cruiseBody.halfHeight };
/** What the fighter must touch to be struck: the body, not the wings (Edward, 2026-12-29). */
export const cruiseContact = cruiseBody;

/** Its exhaust: from its centre back to the nozzle, the flame's length, and its thickness beside a small missile's. */
export const cruisePlume = { nozzle: cruiseBody.halfHeight, flame: 18, thickness: 1.4 };

/** A sideways sway about the line it flies: `reach` pixels either way every `period` seconds, from `phase` radians. */
export type Sway = { reach: number; period: number; phase: number };

/**
 * What a cruise missile does beyond flying straight: sway, climb to its launch point from a silo's mouth at
 * `silo`, leave a launcher's tube at `tube` and spread to its lane as it falls, or seek the fighter.
 */
export type CruiseCourse = {
  sway?: Sway;
  silo?: { x: number; y: number };
  tube?: { x: number; y: number };
  /** Turns toward the fighter for the first `seconds` of its dive, by at most `turn` radians a second. */
  seek?: Seek;
  /** Cannon bolts it takes, if not the usual number. */
  hp?: number;
};
export type Seek = { turn: number; seconds: number };

/** The velocity (`vx`, `vy`) turned toward `to` from `at`, by no more than `most` radians. */
export function turnToward(
  { vx, vy }: { vx: number; vy: number },
  at: { x: number; y: number },
  to: { x: number; y: number },
  most: number,
) {
  const heading = Math.atan2(vy, vx);
  const wanted = Math.atan2(to.y - at.y, to.x - at.x) - heading;
  const apart = Math.atan2(Math.sin(wanted), Math.cos(wanted));
  const turned = heading + Math.max(-most, Math.min(most, apart));
  const speed = Math.hypot(vx, vy);
  return { vx: speed * Math.cos(turned), vy: speed * Math.sin(turned) };
}

/** How a missile leaves a tube: the seconds until it is in its lane at full size, and its size at first. */
export const tubeRules = { seconds: 0.55, startSize: 0.6 };

/** How far a missile `age` seconds out of a tube is on its way to its lane and full size, from 0 to 1. */
export const spread = (age: number) => {
  const share = Math.max(0, Math.min(1, age / tubeRules.seconds));
  return share * share * (3 - 2 * share);
};

/** How far to the side `sway` has carried a missile `age` seconds after its launch. */
export const swayOffset = ({ reach, period, phase }: Sway, age: number) =>
  reach * Math.sin((2 * Math.PI * age) / period + phase);

/** One is gone once its centre is this far past an edge of the playfield. */
const offscreenMargin = 24;

/** Whether a cruise missile at (`x`, `y`) has left the playfield for good. */
export const cruiseGone = (x: number, y: number) =>
  x < -offscreenMargin ||
  x > playfieldWidth + offscreenMargin ||
  y < -offscreenMargin ||
  y > playfieldHeight + offscreenMargin;
