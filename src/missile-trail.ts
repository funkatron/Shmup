// The smoke trail behind an enemy missile. Enemy missiles fly straight, so the trail is the
// line just flown; no path history is kept.

/** The fighter's missile trail lasts 1.2 s; enemy trails are a third of that (Edward, 2026-12-14). */
export const enemyTrailSeconds = 0.4;
const trailSteps = 4;
const trailAlpha = 0.6;

export type TrailSegment = { fromX: number; fromY: number; toX: number; toY: number; alpha: number };

/**
 * The trail behind a missile at (x, y) flying at (vx, vy) for `age` seconds, as fading segments
 * from the tail back. It never reaches behind the launch point.
 */
export function straightTrail(x: number, y: number, vx: number, vy: number, age: number): TrailSegment[] {
  const seconds = Math.min(enemyTrailSeconds, Math.max(0, age));
  if (seconds === 0) return [];
  return Array.from({ length: trailSteps }, (_, step) => {
    const near = (seconds * step) / trailSteps;
    const far = (seconds * (step + 1)) / trailSteps;
    return {
      fromX: x - vx * near,
      fromY: y - vy * near,
      toX: x - vx * far,
      toY: y - vy * far,
      alpha: trailAlpha * (1 - near / enemyTrailSeconds),
    };
  });
}
