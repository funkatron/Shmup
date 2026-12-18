// Bastion roof guns: twin turrets on the valley's side towers. Each turns toward the fighter,
// charges with its aim line showing, then fires a fan. Shared by the game (src/main.ts) and the
// enemy behavior tool (tools/enemy-behavior). Values are the game's as of build 7d3dafa, with
// Edward's Tune runs on builds 3054a3a and 7d3dafa as the new defaults (agents/log.md, 2026-12-17
// and 2026-12-18).
import { bastionGunHp } from "./rules";
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const bastionRules = {
  /** Hit points of each gun. */
  hp: bastionGunHp,
  /** Guns on a roof: two side by side, or one in the middle. */
  guns: 2,
  /** How fast a gun turns, in degrees per second. */
  turn: 150,
  /** Seconds after the roof appears before the first gun starts charging. */
  firstShot: 1,
  /** Extra seconds each further gun waits, so they do not fire together. */
  stagger: 0.3,
  /** Seconds between a gun's fans. */
  interval: 1.5,
  /** Seconds a gun charges, with its aim line showing, before it fires. */
  charge: 0.5,
  /** Shots in a fan. */
  shots: 2,
  /** Degrees between the outermost shots of a fan. */
  fanSpread: 9,
  /** Shot speed in pixels per second. */
  shotSpeed: 200,
};
export type BastionRules = typeof bastionRules;

/** One gun's aim and timers. `charge` is negative while it is turning and cooling down. */
export type BastionGun = { hp: number; angle: number; cooldown: number; charge: number };

/** How far each gun of a pair sits from the middle of the roof. */
const pairOffset = 23.56;
/** Shots leave the barrel this far from the turret's pivot. */
export const bastionMuzzle = 22;
/** Guns hold fire until the roof is this far onto the screen. */
const fireTop = 15;
/** Guns hold fire unless the fighter is at least this far below them. */
const fireClearance = 25;
/** How long the barrel's recoil shows after a shot, and how far it kicks back. */
const recoilSeconds = 0.12;
const recoilDistance = 5;

/** A gun pointing straight down, waiting to start its first charge. */
export function newBastionGun(index: number, rules: BastionRules = bastionRules): BastionGun {
  return { hp: rules.hp, angle: Math.PI / 2, cooldown: rules.firstShot + index * rules.stagger, charge: -1 };
}

/** How far gun `index` sits from the middle of the roof. */
export const bastionGunOffset = (index: number, rules: BastionRules = bastionRules) =>
  rules.guns === 1 ? 0 : index === 0 ? -pairOffset : pairOffset;

/** The heading of each shot of a fan fired along `angle` radians. */
export function bastionFanAngles(angle: number, rules: BastionRules = bastionRules) {
  const spread = (rules.fanSpread * Math.PI) / 180;
  return Array.from({ length: rules.shots }, (_, i) =>
    rules.shots > 1 ? angle + (i / (rules.shots - 1) - 0.5) * spread : angle,
  );
}

/** How far the barrel is kicked back just after a shot, for drawing. */
export const bastionRecoil = (gun: BastionGun, rules: BastionRules = bastionRules) =>
  Math.max(0, 1 - (rules.interval - gun.cooldown) / recoilSeconds) * recoilDistance * (gun.charge < 0 ? 1 : 0);

/** What a gun did in one step: whether it was charging (its aim line shows), and any fan it fired. */
export type BastionGunStep = { charging: boolean; fan?: number[] };

/**
 * Advances a live gun at (`x`, `y`) by `seconds`: turns toward the fighter and cools down, or
 * charges and fires. It acts only while its roof is on screen and the fighter is below it.
 */
export function stepBastionGun(
  gun: BastionGun,
  x: number,
  y: number,
  seconds: number,
  ship: { x: number; y: number },
  rules: BastionRules = bastionRules,
): BastionGunStep {
  if (!(y > fireTop && y < ship.y - fireClearance)) return { charging: false };
  const aim = Math.atan2(ship.y - y, ship.x - x);
  if (gun.charge < 0) {
    const turn = ((rules.turn * Math.PI) / 180) * seconds;
    const delta = Math.atan2(Math.sin(aim - gun.angle), Math.cos(aim - gun.angle));
    gun.angle += Math.min(turn, Math.max(-turn, delta));
    gun.cooldown -= seconds;
    if (gun.cooldown <= 0) gun.charge = rules.charge;
  }
  if (gun.charge < 0) return { charging: false };
  gun.charge -= seconds;
  if (gun.charge > 0) return { charging: true };
  gun.charge = -1;
  gun.cooldown = rules.interval;
  return { charging: true, fan: bastionFanAngles(gun.angle, rules) };
}

/** The roof gun sliders shown by the enemy behavior tool and the ?tune panel. */
export const bastionParams: SliderParam[] = [
  sliderParam("hp", "Hit points per gun", "Body", bastionRules.hp, 1, 20, 1),
  sliderParam("guns", "Guns on a roof", "Body", bastionRules.guns, 1, 2, 1),
  sliderParam("turn", "Turn rate", "Attack", bastionRules.turn, 10, 360, 5, "°/s"),
  sliderParam("firstShot", "First shot after", "Attack", bastionRules.firstShot, 0, 3, 0.1, "s"),
  sliderParam("stagger", "Delay between the guns", "Attack", bastionRules.stagger, 0, 1.5, 0.05, "s"),
  sliderParam("interval", "Time between fans", "Attack", bastionRules.interval, 0.3, 6, 0.1, "s"),
  sliderParam("charge", "Charge time (aim line shown)", "Attack", bastionRules.charge, 0, 2, 0.05, "s"),
  sliderParam("shots", "Shots in a fan", "Attack", bastionRules.shots, 1, 9, 1),
  sliderParam("fanSpread", "Fan spread, between the outermost shots", "Attack", bastionRules.fanSpread, 0, 120, 1, "°"),
  sliderParam("shotSpeed", "Shot speed", "Attack", bastionRules.shotSpeed, 60, 500, 10, "px/s"),
];

/** Roof gun rules from slider values; the slider keys are the rule names. */
export const bastionRulesFrom = (values: SliderValues): BastionRules => ({ ...bastionRules, ...values });
