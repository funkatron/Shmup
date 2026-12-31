// How the fighter's own fire is drawn: the cannon's bolts and muzzle flash, and its missiles' smoke. The flight
// (src/main.ts) and the title (src/title-weapons.ts) both draw with these, so the title shows what is played. A
// missile's flame is in src/missile-plume.ts, and the drones' beams are in src/drones/drone-beams.ts.
import { cannonRules } from "./cannon-fire";
import { missileRules } from "./missile-flight";
import type { PlumeInk } from "./missile-plume";

type Point = { x: number; y: number };
export type FlashInk = {
  fillStyle(color: number, alpha: number): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
};

/** A bolt's layers, drawn outer first: width, colour and opacity. */
const boltLayers = [
  [8, 0x5cff91, 0.13],
  [4, 0x38d978, 1],
  [1.5, 0xe5ffdf, 1],
] as const;

/** A cannon bolt's streak, from its head at `shot` back along its heading. */
export function drawBolt(ink: PlumeInk, shot: Point & { rotation: number }) {
  for (const [width, color, alpha] of boltLayers) {
    ink.lineStyle(width, color, alpha);
    ink.lineBetween(
      shot.x,
      shot.y,
      shot.x - Math.sin(shot.rotation) * cannonRules.boltLength,
      shot.y + Math.cos(shot.rotation) * cannonRules.boltLength,
    );
  }
}

/** How long a muzzle flash takes to fade, in milliseconds. */
export const muzzleFlashMs = 65;
const flashScale = 1.7;
/** The flash at a barrel as it fires. `strength` falls from 1 to 0 as it fades. */
export function drawMuzzleFlash(ink: FlashInk, x: number, y: number, strength = 1) {
  ink.fillStyle(0x9bffb4, 0.65 * strength);
  ink.fillCircle(x, y, 8 * flashScale);
  ink.fillStyle(0xe5ffdf, strength);
  ink.fillCircle(x, y, 3 * flashScale);
}

/** Where a missile has been, and its age there. */
export type TrailPoint = Point & { time: number };

/** Adds where the missile is now to its trail, and forgets what has faded. */
export function extendMissileTrail(points: TrailPoint[], at: Point, age: number) {
  points.push({ x: at.x, y: at.y, time: age });
  while (points.length && points[0].time < age - missileRules.trailSeconds) points.shift();
}

/** The smoke behind one of the fighter's missiles, fading with age. */
export function drawMissileTrail(ink: PlumeInk, points: readonly TrailPoint[], age: number) {
  for (let j = 1; j < points.length; j++) {
    const a = points[j - 1],
      b = points[j];
    ink.lineStyle(3, 0xff9b46, 0.65 * (1 - (age - a.time) / missileRules.trailSeconds));
    ink.lineBetween(a.x, a.y, b.x, b.y);
  }
}
