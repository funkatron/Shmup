import { crownStart } from "./meridian";

export const maxWeaponLevel = 4;
// Approved durabilities (agents/gameplay-specification.md).
export const bastionGunHp = 4;

const wardenTextureWidth = 104;
const arrivalSeconds = 2.6;
const simSliceMs = 50;
const maxSimSlices = 3;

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

export function simSlices(deltaMs: number, remainderMs = 0): { slices: number[]; remainderMs: number } {
  let pending = remainderMs + deltaMs;
  const slices: number[] = [];
  while (pending > 0 && slices.length < maxSimSlices) {
    const slice = Math.min(pending, simSliceMs);
    slices.push(slice);
    pending -= slice;
  }
  return { slices, remainderMs: pending };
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
