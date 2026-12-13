// Shared gameplay rules for the restoration branch.
export const crosshairOffset = 160;
export const pickupRadius = 22;

export function inPlayfield(actor: { active: boolean; visible: boolean; x: number; y: number }) {
  return actor.active && actor.visible && actor.x >= 0 && actor.x <= 360 && actor.y >= 0 && actor.y <= 480;
}

export function crosshairIntersects(
  ship: { x: number; y: number },
  target: { x: number; y: number },
  halfWidth: number,
  halfHeight: number,
) {
  const y = ship.y - crosshairOffset;
  return y >= 0 && Math.abs(target.x - ship.x) <= halfWidth + 5 && Math.abs(target.y - y) <= halfHeight + 5;
}

export function controlsVisible(connected: boolean, override?: boolean) {
  return override ?? !connected;
}
