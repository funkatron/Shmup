// Enemy shots in flight: they fly straight, a drone in their path takes them, and they end on the
// fighter or once they leave the playfield. Walls, damage, scoring and drawing stay in the game
// (src/main.ts); missile exhaust is drawn by src/missile-plume.ts.
import type Phaser from "phaser";
import { droneGuardRadius, droneHitRadius } from "./fighter-shape";
import type { FormationName } from "./formation-hud";
import { playfieldHeight, playfieldWidth } from "./resolution";

type Point = { x: number; y: number };
/** An enemy shot in flight, in pixels per second. A missile also has its age in seconds; an energy shot has none. */
export type EnemyShot = { sprite: Phaser.GameObjects.Image; vx: number; vy: number; missileAge?: number };

/** A shot is gone once its centre is this far past an edge of the playfield. */
const offscreenMargin = 9;

/** Moves a shot in place at (`vx`, `vy`) pixels per second for `seconds`. */
export function flyShot(shot: Point, vx: number, vy: number, seconds: number) {
  shot.x += vx * seconds;
  shot.y += vy * seconds;
}

/** How close a shot must come to a drone to be taken: wider while the drones guard in Defensive. */
export const droneCatchRadius = (mode: FormationName) => (mode === "Defensive" ? droneGuardRadius : droneHitRadius);

/** The first drone, in wing order, within `radius` of the shot; -1 for none. */
export function catchingDrone(drones: readonly Point[], shot: Point, radius: number) {
  return drones.findIndex((drone) => Math.hypot(drone.x - shot.x, drone.y - shot.y) <= radius);
}

/** The shortest distance from `point` to the segment `from`–`to`. */
export function distanceToSegment(point: Point, from: Point, to: Point) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  // How far along the segment its nearest point lies, from 0 at `from` to 1 at `to`.
  const along = lengthSquared ? ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared : 1;
  // The ends are measured directly, so a shot that stops on the circle's edge is not lost to rounding.
  if (along >= 1) return Math.hypot(to.x - point.x, to.y - point.y);
  if (along <= 0) return Math.hypot(from.x - point.x, from.y - point.y);
  return Math.hypot(from.x + dx * along - point.x, from.y + dy * along - point.y);
}

/**
 * Whether a shot that flew from `from` to `to` this step touched the fighter's hit circle. The whole
 * path counts: tested only where it stops, a fast shot can clip the circle between two steps and miss.
 */
export const shotHitsFighter = (from: Point, to: Point, fighter: Point, radius: number) =>
  distanceToSegment(fighter, from, to) <= radius;

/** Whether the shot has left the playfield for good. */
export const shotOffscreen = (shot: Point) =>
  shot.x < -offscreenMargin ||
  shot.x > playfieldWidth + offscreenMargin ||
  shot.y < -offscreenMargin ||
  shot.y > playfieldHeight + offscreenMargin;
