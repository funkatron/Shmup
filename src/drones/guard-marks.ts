// The Defensive formation's marks on the lock overlay: a faint ring for the guard circle around the
// fighter, and a red dashed line from each drone to the shot it has locked (Edward, 2026-12-18).
// The lock circle around each target is drawn with the other drone locks in src/main.ts.
import type Phaser from "phaser";
import { droneRules } from "../drone-fire";

type Point = { x: number; y: number };

export const guardMarks = {
  ringColor: 0xe1bfff,
  ringAlpha: 0.25,
  lineColor: 0xff3b4e,
  lineAlpha: 0.9,
  /** Lengths of each dash and each gap along a lock line, in pixels. */
  dash: 4,
  gap: 3,
};

/** The dashes of a dashed line from `from` to `to`, each `dash` long with `gap` between, the last cut short at `to`. */
export function dashSegments(from: Point, to: Point, dash = guardMarks.dash, gap = guardMarks.gap): [Point, Point][] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (!(length > 0) || !(dash > 0)) return [];
  const ux = (to.x - from.x) / length,
    uy = (to.y - from.y) / length;
  const at = (d: number) => ({ x: from.x + ux * d, y: from.y + uy * d });
  const dashes: [Point, Point][] = [];
  for (let d = 0; d < length; d += dash + Math.max(0, gap)) dashes.push([at(d), at(Math.min(length, d + dash))]);
  return dashes;
}

/** Draws the guard ring around `ship` and a dashed line from each drone to its visible locked shot. */
export function drawGuardMarks(
  ink: Phaser.GameObjects.Graphics,
  ship: Point,
  locks: ReadonlyMap<Point, Point & { visible: boolean }>,
) {
  ink.lineStyle(1, guardMarks.ringColor, guardMarks.ringAlpha);
  ink.strokeCircle(ship.x, ship.y, droneRules.guardRadius);
  ink.lineStyle(1, guardMarks.lineColor, guardMarks.lineAlpha);
  for (const [drone, target] of locks) {
    if (!target.visible) continue;
    for (const [a, b] of dashSegments(drone, target)) ink.lineBetween(a.x, a.y, b.x, b.y);
  }
}
