export function retreatY(startY: number, remaining: number, halfHeight: number) {
  const fraction = Math.max(0, Math.min(1, (3 - remaining) / 3));
  const targetY = Math.min(startY, -halfHeight - 8);
  return startY + (targetY - startY) * fraction;
}
