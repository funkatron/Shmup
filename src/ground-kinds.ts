// What each ground enemy is made of: its hit points, score, size and guns (agents/ground-enemies-plan.md).
import { flakGun, gunboatGun, tankGun, trainCannon, trainGuns, type GroundGunRules } from "./ground-gun";
import type { GroundKind } from "./ground-script";
import { route } from "./meridian";
import type { BlastClass } from "./phosphor";

export type GroundKindRules = {
  hp: number;
  score: number;
  /** What a shot must touch, in world units, for half its width and height on the street. */
  hit: { halfWidth: number; halfHeight: number };
  /** Its gun, if it has one: how high it sits above the unit's base, how far forward, and how far its muzzles reach. */
  gun?: { height: number; forward: number; muzzle: number; rules: GroundGunRules };
  /** The blast it ends in, which is also what the debrief counts it as. */
  blast: BlastClass;
  /** Sounds and bursts as a large ship does. */
  large?: boolean;
};

const car = { halfWidth: 14, halfHeight: 28 };
export const groundKinds: Record<GroundKind, GroundKindRules> = {
  flak: {
    hp: 6,
    score: 150,
    hit: { halfWidth: 22, halfHeight: 22 },
    gun: { height: 14, forward: 0, muzzle: 30, rules: flakGun },
    blast: "flak",
  },
  tank: {
    hp: 8,
    score: 200,
    hit: { halfWidth: 17, halfHeight: 23 },
    gun: { height: 14, forward: 0, muzzle: 34, rules: tankGun },
    blast: "tank",
  },
  sam: { hp: 10, score: 300, hit: { halfWidth: 14, halfHeight: 29 }, blast: "sam" },
  gunboat: {
    hp: 10,
    score: 250,
    hit: { halfWidth: 13, halfHeight: 32 },
    gun: { height: 13, forward: 10, muzzle: 24, rules: gunboatGun },
    blast: "gunboat",
  },
  engine: { hp: 12, score: 250, hit: car, blast: "traincar", large: true },
  guns: {
    hp: 8,
    score: 250,
    hit: car,
    gun: { height: 17, forward: 3, muzzle: 29, rules: trainGuns },
    blast: "traincar",
    large: true,
  },
  cannon: {
    hp: 14,
    score: 250,
    hit: car,
    gun: { height: 18, forward: 0, muzzle: 42, rules: trainCannon },
    blast: "traincar",
    large: true,
  },
};
/** Points on top for the last car of a train. */
export const trainBonus = 1000;

/** A gunboat weaves this far to either side, in world units, this fast, in radians a second. */
export const gunboatWeave = { reach: 12, rate: 0.9 };

/** How high a flak turret's platform starts in each district, to stand on what is at the street's sides there. */
export const flakBase: Record<(typeof route)[number]["id"], number> = {
  port: 18,
  yard: 24,
  valley: 0,
  reactor: 12,
  crown: 28,
};
