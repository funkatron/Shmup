import { crownStart } from "./meridian";

export const maxWeaponLevel = 4;
// Approved durabilities (agents/gameplay-specification.md).
export const bastionGunHp = 4;

const wardenTextureWidth = 104;
const arrivalSeconds = 2.6;
/** The one length of a simulated step, in milliseconds. The traces step at the same length, so they check what is played. */
export const simStepMs = 1000 / 60;
/** At most this many steps run in one frame, 150 ms of flight; the rest is carried to the next. */
const maxSimSteps = 9;
/**
 * A frame this close to a whole number of steps counts as whole. Browsers may round frame times to a
 * millisecond, and without this a steady 60 fps would run no step on some frames and two on others.
 */
const stepSnapMs = 1;

// The volley counter wraps to 0 on the fourth shot. That gap is two steps, and the others are one.
export function cannonRestSteps(volleyAfterShot: number): number {
  if (volleyAfterShot === 0) return 2;
  return 1;
}

const wardenWidths = {
  "super-warden": wardenTextureWidth,
  "patrol-warden": wardenTextureWidth,
} as const;

export function hullHalfWidth(kind: keyof typeof wardenWidths, scale: number): number {
  return (wardenWidths[kind] * scale) / 2;
}

export function cityRouteTime(state: {
  bossPractice: boolean;
  arriving: boolean;
  introTime: number;
  untilBoss: number;
  routeSeconds: number;
  startTime?: number;
}): number {
  const introOffset = state.introTime - arrivalSeconds;
  if (state.arriving) {
    const backdrop = state.bossPractice ? crownStart : (state.startTime ?? 0);
    return backdrop + introOffset;
  }
  return state.routeSeconds - state.untilBoss;
}

/** How many fixed steps this frame runs, and the time carried to the next frame. */
export function fixedSteps(deltaMs: number, remainderMs = 0): { steps: number; remainderMs: number } {
  const pending = remainderMs + deltaMs;
  let steps = Math.floor(pending / simStepMs);
  let left = pending - steps * simStepMs;
  if (simStepMs - left <= stepSnapMs) {
    steps++;
    left = 0;
  } else if (left <= stepSnapMs) left = 0;
  const run = Math.min(steps, maxSimSteps);
  return { steps: run, remainderMs: left + (steps - run) * simStepMs };
}

// Return the first contact along a segment in box-relative coordinates.
export function segmentBoxEntry(x: number, y: number, dx: number, dy: number, halfWidth: number, halfHeight: number) {
  let enter = 0;
  let leave = 1;
  const clip = (offset: number, delta: number, radius: number) => {
    if (!delta) return Math.abs(offset) <= radius;
    const start = (offset - radius) / delta;
    const end = (offset + radius) / delta;
    enter = Math.max(enter, Math.min(start, end));
    leave = Math.min(leave, Math.max(start, end));
    return enter <= leave;
  };
  if (clip(x, dx, halfWidth) && clip(y, dy, halfHeight)) return enter;
}
