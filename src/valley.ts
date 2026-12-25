import { fighterTerrainRadius } from "./fighter-shape";
import { valleyEnd, valleyStart } from "./meridian";
import { segmentBoxEntry } from "./rules";

export type Point = { x: number; y: number };
type ObstacleKind = "tower" | "hangar" | "pylon";
export type Obstacle = {
  entry: number;
  x: number;
  width: number;
  depth: number;
  kind: ObstacleKind;
};

/** Playfield pixels per second that the valley floor scrolls down the screen. */
export const scrollSpeed = 104;
const spawnY = -60;
const shipRadius = fighterTerrainRadius;
export const valleyHitPenalty = 250;

/** Score a terrain hit takes: the penalty, never more than the score, and nothing while invulnerable. */
export function terrainHitCost(score: number, invulnerable: boolean) {
  return invulnerable ? 0 : Math.min(score, valleyHitPenalty);
}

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

/** Where an obstacle's footprint sits on the playfield: the box the fighter's hit circle must stay out of. */
export function obstacleFootprint(obstacle: Obstacle, time: number, shift = 0) {
  return {
    x: obstacle.x + shift - obstacle.width / 2,
    y: obstacleY(obstacle, time) - obstacle.depth / 2,
    width: obstacle.width,
    height: obstacle.depth,
  };
}

export function obstacleShift(shipX: number) {
  return (180 - shipX) * 0.18;
}

/** Hit points of a tower or hangar. Pylons cannot be destroyed. */
export const buildingHp = 50;
/** Seconds from the killing hit until only rubble is left. */
export const collapseSeconds = 0.8;
export const buildingPoints: Partial<Record<ObstacleKind, number>> = { tower: 500, hangar: 300 };
const flashSeconds = 0.2;

export function isDestructible(obstacle: Obstacle) {
  return buildingPoints[obstacle.kind] !== undefined;
}

/** Damage to the valley's buildings during one flight, keyed by each obstacle's entry time. */
export class ValleyBuildings {
  private hitPoints = new Map<number, number>();
  private fallenAt = new Map<number, number>();

  /** Applies damage at a route time. Returns true only for the hit that brings the building down. */
  damage(obstacle: Obstacle, amount: number, time: number) {
    if (!isDestructible(obstacle) || !this.standing(obstacle)) return false;
    const left = (this.hitPoints.get(obstacle.entry) ?? buildingHp) - amount;
    this.hitPoints.set(obstacle.entry, left);
    if (left > 0) return false;
    this.fallenAt.set(obstacle.entry, time);
    return true;
  }

  standing(obstacle: Obstacle) {
    return !this.fallenAt.has(obstacle.entry);
  }

  /** Seconds since the building fell, or undefined while it stands. */
  fallenFor(obstacle: Obstacle, time: number) {
    const at = this.fallenAt.get(obstacle.entry);
    return at === undefined ? undefined : time - at;
  }

  reset() {
    this.hitPoints.clear();
    this.fallenAt.clear();
  }
}

/** The collapse at an age in seconds: the hit flash, how far it has sunk, and whether only rubble is left. */
export function collapse(age: number) {
  const progress = Math.min(1, Math.max(0, age / collapseSeconds));
  return {
    flash: Math.max(0, 1 - age / flashSeconds),
    // Slow at first, then dropping: the structure gives way.
    sink: progress * progress,
    done: progress >= 1,
  };
}

/** Seconds the dust plume and embers linger over the rubble once the collapse ends. */
export const aftermathSeconds = 1.6;
/** Seconds the thrown roof debris takes to land. */
export const debrisSeconds = 1.1;
/** Seconds the dust takes to thicken after the killing hit. */
const dustGatherSeconds = 0.25;

/**
 * The dust, debris and embers around a fallen building at an age in seconds. The plume rises
 * fast and then hangs, thickest as the roof hits the street; debris lands; embers fade with the dust.
 */
export function aftermath(age: number) {
  const total = collapseSeconds + aftermathSeconds;
  const progress = Math.min(1, Math.max(0, age / total));
  const debris = Math.min(1, Math.max(0, age / debrisSeconds));
  return {
    rise: 1 - (1 - progress) ** 2,
    dust: Math.min(1, Math.max(0, age) / dustGatherSeconds) * (1 - progress),
    debris,
    debrisFade: debris < 1 ? 1 - debris ** 3 : 0,
    embers: age < collapseSeconds ? 0 : 1 - progress,
    over: progress >= 1,
  };
}

export function obstacleField(
  start: number,
  end: number,
  startShift = 0,
  endShift = startShift,
  buildings?: ValleyBuildings,
) {
  // A fallen building is rubble the fighter flies over, so it blocks nothing.
  const obstacles = activeObstacles(end).filter((obstacle) => buildings?.standing(obstacle) ?? true);
  const firstObstacle = (from: Point, to: Point, halfWidth = 0, halfHeight = halfWidth, instant = false) => {
    let nearest: { fraction: number; obstacle: Obstacle } | undefined;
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
      if (entry !== undefined && (nearest === undefined || entry < nearest.fraction))
        nearest = { fraction: entry, obstacle };
    }
    return nearest;
  };
  const firstContact = (from: Point, to: Point, halfWidth = 0, halfHeight = halfWidth, instant = false) =>
    firstObstacle(from, to, halfWidth, halfHeight, instant)?.fraction;
  return { obstacles, firstContact, firstObstacle };
}
