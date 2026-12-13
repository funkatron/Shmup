import { valleyEnd, valleyStart } from "./meridian";
import { segmentBoxEntry } from "./rules";

export type Point = { x: number; y: number };
type ObstacleKind = "tower" | "hangar" | "pylon";
type Obstacle = {
  entry: number;
  x: number;
  width: number;
  depth: number;
  kind: ObstacleKind;
};

const scrollSpeed = 104;
const spawnY = -60;
const shipRadius = 8;
export const valleyHitPenalty = 250;

const rows = [
  "left tower",
  "right tower",
  "left pylon",
  "right hangar",
  "center pylon",
  "left hangar",
  "right tower",
  "left tower",
  "right pylon",
  "center tower",
  "right hangar",
  "left tower",
  "right tower",
  "left pylon",
  "right hangar",
  "left hangar",
  "center pylon",
  "right tower",
  "left tower",
  "right pylon",
] as const;

export const valleyObstacles: readonly Obstacle[] = rows.map((row, index) => {
  const [side, kind] = row.split(" ") as ["left" | "center" | "right", ObstacleKind];
  return {
    entry: valleyStart + 10 + index * 2.8,
    x: side === "left" ? 79 : side === "right" ? 281 : 180,
    width: side === "center" ? 104 : 188,
    depth: kind === "hangar" ? 62 : kind === "tower" ? 48 : 32,
    kind,
  };
});

export function valleyDescent(time: number) {
  const fraction = Math.max(0, Math.min(1, (time - valleyStart) / 10, (valleyEnd - time) / 10));
  return fraction * fraction * (3 - 2 * fraction);
}

export function obstacleY(obstacle: Obstacle, time: number) {
  return spawnY + (time - obstacle.entry) * scrollSpeed;
}

/** An obstacle leaves the screen once its top passes this playfield y. */
export const obstacleExitY = 550;

export function activeObstacles(time: number) {
  return valleyObstacles.filter((obstacle) => time >= obstacle.entry && obstacleY(obstacle, time) < obstacleExitY);
}

export function obstacleEntry(
  obstacle: Obstacle,
  from: Point,
  to: Point,
  start: number,
  end: number,
  halfWidth = 0,
  halfHeight = halfWidth,
  startShift = 0,
  endShift = startShift,
) {
  return segmentBoxEntry(
    obstacle.x + startShift - from.x,
    obstacleY(obstacle, start) - from.y,
    to.x - from.x - (endShift - startShift),
    to.y - from.y - (end - start) * scrollSpeed,
    obstacle.width / 2 + halfWidth,
    obstacle.depth / 2 + halfHeight,
  );
}

export function hitsObstacle(
  obstacle: Obstacle,
  from: Point,
  to: Point,
  start: number,
  end: number,
  startShift = 0,
  endShift = startShift,
) {
  return obstacleEntry(obstacle, from, to, start, end, shipRadius, shipRadius, startShift, endShift) !== undefined;
}

export function obstacleShift(shipX: number) {
  return (180 - shipX) * 0.18;
}

export function obstacleField(start: number, end: number, startShift = 0, endShift = startShift) {
  const obstacles = activeObstacles(end);
  const firstContact = (from: Point, to: Point, halfWidth = 0, halfHeight = halfWidth, instant = false) => {
    let nearest: number | undefined;
    for (const obstacle of obstacles) {
      const entry = obstacleEntry(
        obstacle,
        from,
        to,
        instant ? end : start,
        end,
        halfWidth,
        halfHeight,
        instant ? endShift : startShift,
        endShift,
      );
      if (entry !== undefined && (nearest === undefined || entry < nearest)) nearest = entry;
    }
    return nearest;
  };
  return { obstacles, firstContact };
}
