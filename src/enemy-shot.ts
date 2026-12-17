// Enemy shots in flight: they fly straight, a drone in their path takes them, and they end on the
// fighter or once they leave the playfield. Walls, damage, scoring and drawing stay in the game
// (src/main.ts); missile exhaust is drawn by src/missile-plume.ts.
import { droneGuardRadius, droneHitRadius, fighterHitRadius } from "./fighter-shape";
import type { FormationName } from "./formation-hud";
import { playfieldHeight, playfieldWidth } from "./resolution";

type Point = { x: number; y: number };

/** A shot is gone once its centre is this far past an edge of the playfield. */
const offscreenMargin = 9;

/** Moves a shot at (`vx`, `vy`) pixels per second along for `seconds`, in place. */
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

/** Whether the shot has reached the fighter's hit circle. */
export const shotHitsFighter = (shot: Point, fighter: Point) =>
  Math.hypot(shot.x - fighter.x, shot.y - fighter.y) <= fighterHitRadius;

/** Whether the shot has left the playfield for good. */
export const shotOffscreen = (shot: Point) =>
  shot.x < -offscreenMargin ||
  shot.x > playfieldWidth + offscreenMargin ||
  shot.y < -offscreenMargin ||
  shot.y > playfieldHeight + offscreenMargin;
