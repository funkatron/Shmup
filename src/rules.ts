import { crownStart } from "./meridian";

export const maxWeaponLevel = 4;
export const chipOrder = ["cannon", "missile", "double"] as const;
export type ChipKind = (typeof chipOrder)[number];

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

export type ChipReward =
  | { effect: "reserve" }
  | { effect: "cannon"; level: number }
  | { effect: "missile"; level: number }
  | { effect: "drone" }
  | { effect: "none" };

export function collectChip(textureKey: string, loadout: ChipLoadout): ChipReward {
  if (loadoutComplete(loadout)) return { effect: "reserve" };
  if (textureKey === "chip-cannon") {
    return { effect: "cannon", level: Math.min(maxWeaponLevel, loadout.cannonLevel + 1) };
  }
  if (textureKey === "chip-missile") {
    return { effect: "missile", level: Math.min(maxWeaponLevel, loadout.missileLevel + 1) };
  }
  if (textureKey === "chip-double" && loadout.drones < maxWeaponLevel) return { effect: "drone" };
  return { effect: "none" };
}

// A patrol counts as a Warden only when this hit finishes its hull. A plain frigate has no patrol HP.
export function strikePatrol(hp: number, damage: number): { hp: number; countWarden: boolean } {
  if (hp <= 0) return { hp: 0, countWarden: false };
  const next = Math.max(0, hp - damage);
  return { hp: next, countWarden: next === 0 };
}

// Skip a track that is already full. Once every track is full, follow the cycle and bank a reserve.
export function nextChip(index: number, loadout: ChipLoadout): { kind: ChipKind; nextIndex: number } {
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
  return wardenWidths[kind] * scale / 2;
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
    const backdrop = state.bossPractice ? crownStart : state.startTime ?? 0;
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

// One city draw covers every slice this frame. The slices still substep combat.
export function frameStep(deltaMs: number, remainderMs = 0): { slices: number[]; remainderMs: number; cityMs: number } {
  const stepped = simSlices(deltaMs, remainderMs);
  let cityMs = 0;
  for (const slice of stepped.slices) cityMs += slice;
  return { slices: stepped.slices, remainderMs: stepped.remainderMs, cityMs };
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
