import { crownStart } from "./meridian";

export const maxWeaponLevel = 4;
// Approved durabilities (agents/gameplay-specification.md).
export const bastionGunHp = 4;
export const chipOrder = ["cannon", "missile", "double"] as const;
export type ChipKind = (typeof chipOrder)[number];
const chipTexturePrefix = "chip-";
/** The texture a chip of `kind` wears. */
export const chipTexture = (kind: ChipKind) => chipTexturePrefix + kind;
/** The kind of chip wearing `texture`, if it is a chip's. */
export const chipKindOf = (texture: string) => chipOrder.find((kind) => chipTexture(kind) === texture);

export type ChipLoadout = {
  cannonLevel: number;
  missileLevel: number;
  drones: number;
};

const wardenTextureWidth = 104;
const arrivalSeconds = 2.6;
const simSliceMs = 50;
const maxSimSlices = 3;

export function trackFull(kind: ChipKind, loadout: ChipLoadout): boolean {
  if (kind === "cannon") return loadout.cannonLevel >= maxWeaponLevel;
  if (kind === "missile") return loadout.missileLevel >= maxWeaponLevel;
  return loadout.drones >= maxWeaponLevel;
}

export function loadoutComplete(loadout: ChipLoadout): boolean {
  return trackFull("cannon", loadout) && trackFull("missile", loadout) && trackFull("double", loadout);
}

// Skip a track that is already full. Once every track is full, follow the cycle and bank a reserve.
// Only one chip falls at a time: a drop while one is `falling` takes its place as the same kind and
// leaves the cycle where it was, so that chip is not lost from the cycle. A falling chip whose track
// has since filled (the tune panel can do that mid-flight) gives way to the cycle instead.
export function nextChip(
  index: number,
  loadout: ChipLoadout,
  falling?: ChipKind,
): { kind: ChipKind; nextIndex: number } {
  if (falling && (!trackFull(falling, loadout) || loadoutComplete(loadout))) return { kind: falling, nextIndex: index };
  if (loadoutComplete(loadout)) {
    const at = index % chipOrder.length;
    return { kind: chipOrder[at], nextIndex: (at + 1) % chipOrder.length };
  }
  for (let step = 0; step < chipOrder.length; step++) {
    const at = (index + step) % chipOrder.length;
    const kind = chipOrder[at];
    if (!trackFull(kind, loadout)) {
      return { kind, nextIndex: (at + 1) % chipOrder.length };
    }
  }
  const at = index % chipOrder.length;
  return { kind: chipOrder[at], nextIndex: (at + 1) % chipOrder.length };
}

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
