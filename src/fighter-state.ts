// The fighter's weapons, and what a hit does to it. Every hit goes through FlightScene.strikeFighter
// (src/main.ts), which asks here what it costs.
import { maxWeaponLevel } from "./rules";
import type { HitSource } from "./survival";
import { terrainHitCost } from "./valley";

/**
 * The fighter's weapon levels, and the seconds it is still safe from hits (src/survival.ts). Its
 * position stays on its sprite, and its drones with the wing.
 */
export type FighterState = { cannonLevel: number; missileLevel: number; safeSeconds: number };

export const newFighter = (): FighterState => ({ cannonLevel: 1, missileLevel: 0, safeSeconds: 0 });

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
export type HitOutcome = { terrain: boolean; scoreCost: number };

/** What one hit on the fighter does: whether it counts as terrain, and the score it takes. */
export function hitOutcome(source: HitSource, score: number, invulnerable: boolean): HitOutcome {
  const terrain = source === "terrain";
  return { terrain, scoreCost: terrain ? terrainHitCost(score, invulnerable) : 0 };
}
