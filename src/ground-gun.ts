// The guns of the ground enemies (agents/ground-enemies-plan.md): the valley's roof guns' aiming and timing
// (src/bastion.ts), with bursts, a truce, and headings in the street's plane for drawing.
import { bastionFanAngles, newBastionGun, stepBastionGun, type BastionGun, type BastionRules } from "./bastion";

export type GroundGunRules = BastionRules & {
  /** Volleys fired one after another along one heading, and the seconds between them. */
  burst: number;
  burstGap: number;
};
/** A gun's aim and timers, with what is left of the burst it is firing. */
export type GroundGun = BastionGun & {
  sinceFired: number;
  burst: { left: number; next: number; angle: number };
};

// Each kind has its own copy, since each is tuned on its own (src/ground-tuning.ts).
const shared: GroundGunRules = {
  hp: 0,
  guns: 1,
  turn: 170,
  firstShot: 0.5,
  stagger: 0,
  interval: 1.4,
  charge: 0.45,
  shots: 3,
  fanSpread: 24,
  shotSpeed: 210,
  burst: 1,
  burstGap: 0.15,
};
export const flakGun: GroundGunRules = { ...shared, charge: 0.65, shots: 1, shotSpeed: 160 };
export const tankGun: GroundGunRules = {
  ...shared,
  interval: 1.8,
  charge: 0.4,
  shots: 1,
  fanSpread: 0,
  shotSpeed: 170,
  burst: 1,
  burstGap: 0.15,
};
export const gunboatGun: GroundGunRules = {
  ...shared,
  firstShot: 1.1,
  interval: 2,
  charge: 0.7,
  shots: 1,
  shotSpeed: 130,
  burst: 2,
};
export const trainGuns: GroundGunRules = { ...shared, turn: 125, firstShot: 1, shots: 1, shotSpeed: 150 };
export const trainCannon: GroundGunRules = {
  ...shared,
  turn: 90,
  interval: 2.4,
  firstShot: 1,
  charge: 0.8,
  shots: 1,
  fanSpread: 6,
  shotSpeed: 120,
  burst: 2,
};

const recoilSeconds = 0.12;

export const newGroundGun = (rules: GroundGunRules): GroundGun => ({
  ...newBastionGun(0, rules),
  sinceFired: Infinity,
  burst: { left: 0, next: 0, angle: 0 },
});

/**
 * Advances a gun at (`x`, `y`) on the playfield by `seconds`, returning the headings of the rounds it fires.
 * In a `truce` it goes on turning, and finishes a charge or a burst already begun, but starts nothing.
 */
export function stepGroundGun(
  gun: GroundGun,
  at: { x: number; y: number },
  seconds: number,
  ship: { x: number; y: number },
  rules: GroundGunRules,
  truce: boolean,
): { charging: boolean; fan?: number[] } {
  gun.sinceFired += seconds;
  if (gun.burst.left > 0) {
    gun.burst.next -= seconds;
    if (gun.burst.next > 0) return { charging: false };
    gun.burst.left--;
    gun.burst.next += rules.burstGap;
    gun.sinceFired = 0;
    return { charging: false, fan: bastionFanAngles(gun.burst.angle, rules) };
  }
  if (truce && gun.charge < 0) gun.cooldown = Math.max(gun.cooldown, 2 * seconds);
  const step = stepBastionGun(gun, at.x, at.y, seconds, ship, rules);
  if (step.fan) {
    gun.sinceFired = 0;
    gun.burst = { left: rules.burst - 1, next: rules.burstGap, angle: gun.angle };
  }
  return step;
}

/** How a gun shows: how far through its charge, and how far kicked back by its last shot, each from 0 to 1. */
export const gunCharge = (gun: GroundGun, rules: GroundGunRules) =>
  gun.charge < 0 || rules.charge <= 0 ? 0 : 1 - gun.charge / rules.charge;
export const gunRecoil = (gun: GroundGun) => Math.max(0, 1 - gun.sinceFired / recoilSeconds);
