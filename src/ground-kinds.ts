// What each ground enemy is made of: its hit points, score, size and guns (agents/ground-enemies-plan.md).
import { flakGun, tankGun, type GroundGunRules } from "./ground-gun";
import type { GroundKind } from "./ground-script";
import { route } from "./meridian";

export type GroundKindRules = {
  hp: number;
  score: number;
  /** What a shot must touch, in world units, for half its width and height on the street. */
  hit: { halfWidth: number; halfHeight: number };
  /** How high its gun sits above its own base, and how far its muzzles reach from the mount. */
  gunHeight: number;
  muzzle: number;
  gun: GroundGunRules;
};

export const groundKinds: Record<GroundKind, GroundKindRules> = {
  flak: { hp: 6, score: 150, hit: { halfWidth: 22, halfHeight: 22 }, gunHeight: 14, muzzle: 30, gun: flakGun },
  tank: { hp: 8, score: 200, hit: { halfWidth: 17, halfHeight: 23 }, gunHeight: 14, muzzle: 34, gun: tankGun },
};

/** How high a flak turret's platform starts in each district, to stand on what is at the street's sides there. */
export const flakBase: Record<(typeof route)[number]["id"], number> = {
  port: 18,
  yard: 24,
  valley: 0,
  reactor: 12,
  crown: 28,
};
