// Shared gameplay rules for the restoration branch.
export const pickupRadius = 22;

export function inPlayfield(actor: { active: boolean; visible: boolean; x: number; y: number }) {
  return actor.active && actor.visible && actor.x >= 0 && actor.x <= 360 && actor.y >= 0 && actor.y <= 480;
}

export function controlsVisible(connected: boolean, override?: boolean) {
  return override ?? !connected;
}
