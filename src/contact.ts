// The fighter flying into an enemy's hull (Edward, 2026-12-26). What it costs is in src/survival.ts;
// which part of each enemy counts is its handler's `contactArea`.
import type { HitArea } from "./enemy-handler";

type Point = { x: number; y: number };

/** Whether the fighter's centre is inside `area` about `actor`, grown by `radius` on every side. */
export const touchesHull = (ship: Point, actor: Point, area: HitArea, radius: number) =>
  Math.abs(ship.x - actor.x) <= area.halfWidth + radius && Math.abs(ship.y - actor.y) <= area.halfHeight + radius;
