// The SAM vehicle: it drives down the street, stops, raises its rack, launches two missiles that climb and
// then seek the fighter for a moment, lowers the rack and drives on (Edward, 2026-12-29: "Let's also add
// mobile surface-to-air missile vehicles"). agents/ground-enemies-plan.md, piece 3.
import type { CruiseCourse } from "./cruise-missile";

export const samRules = {
  /** Seconds it drives before its first stop, and between one salvo and the next stop. */
  firstDrive: 2.2,
  drive: 1.4,
  /** Seconds the rack takes to go up, and to come down. */
  raise: 0.9,
  lower: 0.6,
  /** Missiles in a salvo, and the seconds between them. */
  missiles: 2,
  gap: 0.5,
  /** It stops to fire only between these heights on the playfield, so its missiles have room to climb and dive. */
  highest: 20,
  lowest: 270,
};

/** Its missiles: slower than a curtain's, taking two cannon bolts, and seeking only at first, so a late swerve beats them. */
export const samMissile = {
  speed: 190,
  course: { hp: 2, seek: { turn: (70 * Math.PI) / 180, seconds: 1.4 } } satisfies CruiseCourse,
};

export type SamState = { phase: "drive" | "raise" | "launch" | "lower"; left: number; spent: number };
export const newSam = (): SamState => ({ phase: "drive", left: samRules.firstDrive, spent: 0 });

/** How far its rack is up, from 0 to 1. */
export function samRack({ phase, left }: SamState) {
  if (phase === "drive") return 0;
  if (phase === "launch") return 1;
  return phase === "raise" ? 1 - left / samRules.raise : left / samRules.lower;
}

/**
 * Advances a vehicle whose middle is `y` down the playfield, returning whether a missile leaves this step. It
 * drives on past a stop it may not make: in a `truce`, or too near an edge of the screen.
 */
export function stepSam(sam: SamState, seconds: number, y: number, truce: boolean): boolean {
  sam.left = Math.max(0, sam.left - seconds);
  if (sam.left > 0) return false;
  if (sam.phase === "drive") {
    if (truce || y < samRules.highest || y > samRules.lowest) return false;
    Object.assign(sam, { phase: "raise", left: samRules.raise, spent: 0 });
  } else if (sam.phase === "raise") {
    Object.assign(sam, { phase: "launch", left: 0 });
  } else if (sam.phase === "launch") {
    if (sam.spent === samRules.missiles) {
      Object.assign(sam, { phase: "lower", left: samRules.lower });
      return false;
    }
    sam.spent++;
    sam.left = samRules.gap;
    return true;
  } else Object.assign(sam, { phase: "drive", left: samRules.drive });
  return false;
}
