export const raiderDuration = 7;

/** Independent of the carrier wave's mirror state once a pass has begun. */
export function raiderPosition(age: number, mirrored: boolean) {
  const phase = age * 1.5;
  const x = 180 + 90 * Math.sin(phase * 0.75);
  const retreat = Math.max(0, Math.min(1, (age - 5.8) / 1.2));
  const patrolY = 65 + 210 * (0.5 - 0.5 * Math.cos(phase * 0.9)) - 140 * (1 - Math.min(1, age / 0.65));
  return { x: mirrored ? 360 - x : x, y: patrolY + (-55 - patrolY) * retreat * retreat };
}

export function retreatY(startY: number, remaining: number, halfHeight: number) {
  const fraction = Math.max(0, Math.min(1, (3 - remaining) / 3));
  const targetY = Math.min(startY, -halfHeight - 8);
  return startY + (targetY - startY) * fraction;
}
