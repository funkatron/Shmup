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

/** The texture a cruise missile is drawn with, and the one it flashes to when hit. */
export const cruiseHull = "enemy-missile";

/** What a shot must touch, centred on the sprite: the drawn body with a little room, since it is narrow and moving. */
export const cruiseHit = { halfWidth: 8, halfHeight: 12 };
/** What the fighter must touch to be struck: the body's core, as slim as the round it used to be. */
export const cruiseContact = { halfWidth: 2, halfHeight: 8 };

/** A sideways sway about the line it flies: `reach` pixels either way every `period` seconds, from `phase` radians. */
export type Sway = { reach: number; period: number; phase: number };

/** How far to the side `sway` has carried a missile `age` seconds after its launch. */
export const swayOffset = ({ reach, period, phase }: Sway, age: number) =>
  reach * Math.sin((2 * Math.PI * age) / period + phase);

/** One is gone once its centre is this far past an edge of the playfield. */
const offscreenMargin = 14;

/** Whether a cruise missile at (`x`, `y`) has left the playfield for good. */
export const cruiseGone = (x: number, y: number) =>
  x < -offscreenMargin ||
  x > playfieldWidth + offscreenMargin ||
  y < -offscreenMargin ||
  y > playfieldHeight + offscreenMargin;
