// Drone lasers: every drone fires together while the cannon is held, each along its own heading.

/** Seconds between drone volleys (approved rate: one shot per second per drone). */
export const droneVolleyInterval = 1;

/**
 * Advances the shared volley timer by one frame and returns its new value. While the cannon is
 * held and the timer has run out, calls `fire`, which returns how many drones fired. The timer
 * restarts only when at least one did, so drones waiting for a target fire as soon as one appears.
 * The timer keeps running while the cannon is released, so tapping cannon cannot beat the rate.
 */
export function droneVolley(cooldown: number, seconds: number, cannonHeld: boolean, fire: () => number) {
  const remaining = Math.max(0, cooldown - seconds);
  if (!cannonHeld || remaining > 0.000001) return remaining;
  return fire() > 0 ? droneVolleyInterval : remaining;
}

/** Unit direction of a beam from a drone rotated `rotation` radians clockwise from straight up. */
export function beamHeading(rotation: number) {
  return { dx: Math.sin(rotation), dy: -Math.cos(rotation) };
}
