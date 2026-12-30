// The fighter's weapons and its safe time. What a hit costs is in src/survival.ts.
import { maxWeaponLevel } from "./rules";

/**
 * The fighter's weapon levels, and the seconds it is still safe from hits (src/survival.ts). Its
 * position stays on its sprite, and its drones with the wing.
 */
export type FighterState = { cannonLevel: number; missileLevel: number; safeSeconds: number };

/** Every weapon starts at this level, and a lost ship never takes one below it (Edward, 2026-12-30). */
export const startLevel = 1;

export const newFighter = (): FighterState => ({
  cannonLevel: startLevel,
  missileLevel: startLevel,
  safeSeconds: 0,
});

/** Sets both weapon levels, as the playtest loadout does. */
export function setWeapons(fighter: FighterState, loadout: { cannon: number; missiles: number }) {
  fighter.cannonLevel = loadout.cannon;
  fighter.missileLevel = loadout.missiles;
}

/** Raises one weapon a level, up to the top level. */
export function raiseWeapon(fighter: FighterState, weapon: "cannon" | "missile") {
  const track = weapon === "cannon" ? "cannonLevel" : "missileLevel";
  fighter[track] = Math.min(maxWeaponLevel, fighter[track] + 1);
}

export type { HitSource } from "./survival";
