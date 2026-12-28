// The weapon chips' rules: which kind drops next, where it falls, when the fighter reaches it, and what
// collecting it does. The chip's sprite holds its position and kind, and the scene (src/main.ts) applies
// the effect. How a chip looks is in src/pickup-chip.ts.
import { fighterPickupReach } from "./fighter-shape";
import { playfieldWidth } from "./resolution";
import { maxWeaponLevel } from "./rules";
import { survivalRules, type WeaponTrack } from "./survival";

type Point = { x: number; y: number };

/** How many chips can fall at once: four from carriers, and three thrown from a wreck. */
export const maxFallingChips = 7;

/** The widest the chip's pulsing outline gets, in pixels. */
export const pickupRadius = 22;

export const chipRules = {
  /** Pixels per second, down and sideways. */
  fallSpeed: 68,
  driftSpeed: 20,
  /** A chip below this is gone. */
  exitY: 490,
  /** A chip starts at least this far from the playfield's sides. */
  edgeMargin: 8,
  /** Points for collecting one. */
  score: 50,
};

/** How the wreck of the fighter throws its chips: up the screen first, then falling as any chip does. */
export const throwRules = {
  /** Starting speed up the screen, and between neighbouring chips sideways, in pixels per second. */
  riseSpeed: 330,
  spreadSpeed: 70,
  /** The throw's speed falls to about a third in each of these many seconds. */
  settleSeconds: 0.6,
  /** A thrown chip goes no higher than this, under the display's top bar. */
  topY: 44,
};

/** How a falling chip moves besides its fall: `drift` stays, and the throw's `rise` and `spread` die away. */
export type ChipMotion = { drift: number; rise: number; spread: number };

export const chipOrder = ["cannon", "missile", "double"] as const;
type TrackKind = (typeof chipOrder)[number];
/** The three weapon tracks take turns; a bomb comes outside their cycle (src/bomb.ts). */
export type ChipKind = TrackKind | "bomb";
const chipKinds: readonly ChipKind[] = [...chipOrder, "bomb"];
const chipTexturePrefix = "chip-";
/** The texture a chip of `kind` wears. */
export const chipTexture = (kind: ChipKind) => chipTexturePrefix + kind;
/** The kind of chip wearing `texture`, if it is a chip's. */
export const chipKindOf = (texture: string) => chipKinds.find((kind) => chipTexture(kind) === texture);

export type ChipLoadout = {
  cannonLevel: number;
  missileLevel: number;
  drones: number;
  /** Reserve drones banked. Left out, the reserves count as full. */
  reserves?: number;
};

const reservesFull = (reserves: number | undefined) => (reserves ?? Infinity) >= survivalRules.reserveCap;

/**
 * Whether no chip of `kind` is wanted. The drone track has room until four drones fly and every
 * reserve is banked, so drone chips keep coming for the shield (Edward, 2026-12-27).
 */
export function trackFull(kind: TrackKind, loadout: ChipLoadout): boolean {
  if (kind === "cannon") return loadout.cannonLevel >= maxWeaponLevel;
  if (kind === "missile") return loadout.missileLevel >= maxWeaponLevel;
  return loadout.drones >= maxWeaponLevel && reservesFull(loadout.reserves);
}

export function loadoutComplete(loadout: ChipLoadout): boolean {
  return trackFull("cannon", loadout) && trackFull("missile", loadout) && trackFull("double", loadout);
}

// Skip a track that is already full. Once every track is full, follow the cycle: any chip pays a bonus.
// The kinds already `falling` count as collected, so two chips do not offer the same last level
// while another track still has room.
// When no more chips can fall, the drop takes the place of one: it keeps the `replaced` chip's kind and
// leaves the cycle where it was, so that chip is not lost from the cycle. `falling` leaves that chip out.
// A replaced chip whose track has since filled (the tune panel can do that mid-flight) gives way to the
// cycle instead.
export function nextChip(
  index: number,
  current: ChipLoadout,
  falling: readonly ChipKind[] = [],
  replaced?: ChipKind,
): { kind: ChipKind; nextIndex: number } {
  const count = (kind: ChipKind) => falling.filter((other) => other === kind).length;
  const loadout: ChipLoadout = {
    cannonLevel: current.cannonLevel + count("cannon"),
    missileLevel: current.missileLevel + count("missile"),
    drones: current.drones + count("double"),
    // A drone chip falling with four drones already flying will bank a reserve.
    reserves:
      current.reserves === undefined
        ? undefined
        : current.reserves + Math.max(0, Math.min(current.drones, maxWeaponLevel) + count("double") - maxWeaponLevel),
  };
  // A bomb belongs to no track, so the drop that takes its place is a bomb still.
  if (replaced === "bomb") return { kind: replaced, nextIndex: index };
  if (replaced && (!trackFull(replaced, loadout) || loadoutComplete(loadout)))
    return { kind: replaced, nextIndex: index };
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

/** Whether cannon, missiles and drones are all at the top level, when any chip banks a reserve drone. */
export const chipBanksReserve = (levels: { cannon: number; missiles: number; drones: number }) =>
  levels.cannon === maxWeaponLevel && levels.missiles === maxWeaponLevel && levels.drones === maxWeaponLevel;

/** Where a chip dropped at (`x`, `y`) starts, and which way it drifts: kept on screen, towards the centre. */
export function chipDrop(x: number, y: number): Point & ChipMotion {
  const startX = Math.max(chipRules.edgeMargin, Math.min(playfieldWidth - chipRules.edgeMargin, x));
  const drift = startX < playfieldWidth / 2 ? chipRules.driftSpeed : -chipRules.driftSpeed;
  return { x: startX, y, drift, rise: 0, spread: 0 };
}

/**
 * The chips a destroyed fighter throws: one for each weapon that lost a level, and a drone chip as a
 * bonus (Edward, 2026-12-27: "Lose 2, throw 3").
 */
export const wreckChips = (lost: readonly WeaponTrack[]): ChipKind[] => [...lost, "double"];

/**
 * Which `count` chips to throw, by their place in `chips`: those not falling first, then the lowest,
 * the next to be lost. Chosen together, so no thrown chip takes the place of another.
 */
export function throwSlots(chips: readonly { visible: boolean; y: number }[], count: number): number[] {
  const order = chips.map((_, index) => index);
  const height = (index: number) => (chips[index].visible ? chips[index].y : Infinity);
  // Infinity less Infinity is not a number, so two spare chips keep their order.
  return order.sort((a, b) => height(b) - height(a) || a - b).slice(0, count);
}

/** Where chip `index` of `count` thrown from a wreck at (`x`, `y`) starts, and how it flies: fanned out, up the screen. */
export function throwChip(index: number, count: number, x: number, y: number): Point & ChipMotion {
  const lane = index - (count - 1) / 2;
  return { ...chipDrop(x, y), rise: throwRules.riseSpeed, spread: lane * throwRules.spreadSpeed };
}

/** Moves a falling chip in place, and lets the speed it was thrown with die away. */
export function stepChip(chip: Point, motion: ChipMotion, seconds: number): void {
  chip.x += (motion.drift + motion.spread) * seconds;
  chip.y += (chipRules.fallSpeed - motion.rise) * seconds;
  if (!motion.rise) return;
  chip.x = Math.max(chipRules.edgeMargin, Math.min(playfieldWidth - chipRules.edgeMargin, chip.x));
  chip.y = Math.max(throwRules.topY, chip.y);
  const kept = Math.exp(-seconds / throwRules.settleSeconds);
  motion.rise *= kept;
  motion.spread *= kept;
}

/** Whether the fighter is close enough to collect the chip. */
export const chipReached = (chip: Point, fighter: Point) =>
  Math.hypot(chip.x - fighter.x, chip.y - fighter.y) <= pickupRadius + fighterPickupReach;

/** Whether the chip has fallen off the bottom of the screen. */
export const chipLeft = (chip: Point) => chip.y > chipRules.exitY;

export type ChipEffect = "bomb" | "reserve" | "bonus" | "cannon" | "missile" | "drone" | "none";

/**
 * What collecting a chip of `kind` does at these levels. A drone chip launches a drone, or with four
 * flying banks a reserve. Any chip banks one when every level is at the top. Past the cap, a chip that
 * would have banked one pays a bonus. A bomb chip is a bomb at any level. `reserves` left out counts as 0 banked.
 */
export function chipEffect(
  kind: ChipKind,
  levels: { cannon: number; missiles: number; drones: number; reserves?: number },
): ChipEffect {
  if (kind === "bomb") return "bomb";
  const banks = reservesFull(levels.reserves ?? 0) ? "bonus" : "reserve";
  if (chipBanksReserve(levels)) return banks;
  if (kind === "cannon") return levels.cannon < maxWeaponLevel ? "cannon" : "none";
  if (kind === "missile") return levels.missiles < maxWeaponLevel ? "missile" : "none";
  return levels.drones < maxWeaponLevel ? "drone" : banks;
}
