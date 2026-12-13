export const raiderDuration = 7;

/** Independent of the carrier wave's mirror state once a pass has begun. */
export function raiderPosition(age: number, mirrored: boolean) {
  const phase = age * 1.5;
  const x = 180 + 90 * Math.sin(phase * 0.75);
  const retreat = Math.max(0, Math.min(1, (age - 5.8) / 1.2));
  const patrolY = 65 + 210 * (0.5 - 0.5 * Math.cos(phase * 0.9)) - 140 * (1 - Math.min(1, age / 0.65));
  return { x: mirrored ? 360 - x : x, y: patrolY + (-55 - patrolY) * retreat * retreat };
}

export function strikerPosition(age: number, lane: number, direction: number) {
  const progress = age * 1.7;
  const entry = Math.min(1, progress / 1.1);
  const p = Math.max(0, progress - 1.1);
  const exit = Math.max(0, Math.min(1, (age - 5.3) / 0.7));
  const x = 180 + lane * 40 + 45 * Math.sin(p * 2.5 + lane * 0.8);
  // Every squadron member exits past the same edge, not just its leading ships.
  const outside = direction > 0 ? 390 : -30;
  return { x: x + (outside - x) * exit, y: 95 - Math.abs(lane) * 22 - 190 * (1 - entry) + p * 30, entry, exit };
}

export function retreatY(startY: number, remaining: number, halfHeight: number) {
  const fraction = Math.max(0, Math.min(1, (3 - remaining) / 3));
  const targetY = Math.min(startY, -halfHeight - 8);
  return startY + (targetY - startY) * fraction;
}
