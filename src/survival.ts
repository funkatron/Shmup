// What a hit on the fighter costs: lives, the safe time after one is lost, the weapon levels that go
// with it, the automatic shield a banked reserve drone gives, and the bonuses around them. Plain
// functions over the run's records, with no Phaser, page, storage or audio.
import { bombRules } from "./bomb";
import { startLevel, type FighterState } from "./fighter-state";
import {
  changedSliders,
  sliderDefaults,
  sliderParam,
  unlimitedAtTopUnit,
  type SliderParam,
  type SliderValues,
} from "./slider-param";
import type { RunState } from "./run-state";

export const survivalRules = {
  lives: 3,
  maxLives: 5,
  /** Seconds of safety after a life is lost. */
  safeSeconds: 4,
  /** Seconds of safety after the shield fires. */
  shieldSeconds: 1,
  /** Weapon levels lost with a life, from the cannon and from the missiles. */
  powerLoss: 1,
  /** The most reserve drones that can be banked. */
  reserveCap: 5,
  /** Damage an enemy takes when the fighter touches its hull. */
  contactDamage: 12,
  /** The share of an enemy's hit area, about its centre, that the fighter must touch. */
  contactCore: 0.6,
  /** The score that wins the first extra life, and the score between each one after it. */
  extendAt: 30000,
  extendEvery: 50000,
  /** Points for each life left when the route is cleared. */
  lifeBonus: 5000,
  /** Points for a chip that cannot bank another reserve: the first, the rise for each one after, and the most. */
  surplusBonus: { first: 500, step: 500, most: 5000 },
  /** How many times a lost run can be continued: unlimited unless Options says otherwise (Edward, 2026-12-26). */
  continues: Infinity,
  /** Seconds from the end of a run to its debrief: the Super Warden's last explosion finishes first. */
  endSeconds: { cleared: 5.22, lost: 2.5 },
  /** Enemy shots and missiles fly at this share of their own speed. A tuning aid until M4. */
  shotSpeedShare: 1,
};
export type SurvivalRules = typeof survivalRules;

/** How a run ends: the Super Warden falls, or the last life is lost. */
export type RunEnd = "cleared" | "lost";

/** What struck the fighter. */
export type HitSource = "shot" | "terrain" | "blade" | "beam" | "hull";

/** What makes a hit cost nothing. */
export type HitFlags = {
  /** The Tune panel's Invulnerable switch. */
  invulnerable: boolean;
  /** The attract demo. */
  demo: boolean;
  /** A scripted flight the pilot does not steer: the arrival. */
  scripted: boolean;
  /** The run is already lost. */
  lost: boolean;
};

/** A weapon that can lose a level. */
export type WeaponTrack = "cannon" | "missile";

export type HitResult =
  /** The fighter is safe, or the run is already lost: nothing is counted or shown. */
  | { kind: "none" }
  /** Counted and shown, at no cost. */
  | { kind: "free" }
  /** A reserve drone was spent in place of a life. */
  | { kind: "shield" }
  /** A life was lost; `last` when none are left, and then the weapons stay as they are for a continue. `lost` names the weapons that fell a level. */
  | { kind: "life"; last: boolean; lost: WeaponTrack[] };

export const isSafe = (fighter: FighterState) => fighter.safeSeconds > 0;

/** Counts the safe time down to 0. */
export function stepSafety(fighter: FighterState, seconds: number) {
  fighter.safeSeconds = Math.max(0, fighter.safeSeconds - seconds);
}

/**
 * Decides one hit on the fighter and applies it to the run and the wing's reserves. The safe time
 * starts here, so a second hit in the same step finds the fighter already safe.
 */
export function takeHit(
  run: RunState,
  wing: { reserves: number },
  flags: HitFlags,
  rules: SurvivalRules = survivalRules,
): HitResult {
  const { fighter } = run;
  if (flags.lost || isSafe(fighter)) return { kind: "none" };
  if (flags.invulnerable || flags.demo || flags.scripted) return { kind: "free" };
  if (wing.reserves > 0) {
    wing.reserves--;
    fighter.safeSeconds = rules.shieldSeconds;
    return { kind: "shield" };
  }
  run.lives--;
  if (run.lives <= 0) return { kind: "life", last: true, lost: [] };
  const before = { cannon: fighter.cannonLevel, missile: fighter.missileLevel };
  fighter.cannonLevel = Math.max(startLevel, fighter.cannonLevel - rules.powerLoss);
  fighter.missileLevel = Math.max(startLevel, fighter.missileLevel - rules.powerLoss);
  run.surplusChips = 0;
  fighter.safeSeconds = rules.safeSeconds;
  const lost: WeaponTrack[] = [];
  if (fighter.cannonLevel < before.cannon) lost.push("cannon");
  if (fighter.missileLevel < before.missile) lost.push("missile");
  return { kind: "life", last: false, lost };
}

/** Whether a lost run may be continued. */
export const canContinue = (run: RunState, rules: SurvivalRules = survivalRules) => run.continuesUsed < rules.continues;

/**
 * Takes a lost run up again: full lives and a score from 0 that sets no high score, with the weapons and
 * drones it had when it was lost (Edward, 2026-12-28).
 */
export function continueRun(run: RunState, rules: SurvivalRules = survivalRules) {
  run.lives = rules.lives;
  run.score = 0;
  run.scoreCounted = false;
  run.nextExtend = rules.extendAt;
  run.surplusChips = 0;
  run.bombs = bombRules.start;
  run.fighter.safeSeconds = rules.safeSeconds;
  run.continuesUsed++;
}

/** The bonus for a chip that cannot bank another reserve. It rises with each one until a life is lost. */
export function surplusBonus(run: RunState, rules: SurvivalRules = survivalRules) {
  const { first, step, most } = rules.surplusBonus;
  return Math.min(most, first + step * run.surplusChips++);
}

/**
 * The extra lives the run's score has won since the last call, never taking the run past the most
 * lives. Moves the next winning score on; the caller adds the lives.
 */
export function extendsWon(run: RunState, rules: SurvivalRules = survivalRules) {
  let won = 0;
  while (run.score >= run.nextExtend) {
    run.nextExtend += rules.extendEvery;
    if (run.lives + won < rules.maxLives) won++;
  }
  return won;
}

const blinksPerSecond = 12;
const blinkDim = 0.35;
/** How strongly the fighter is drawn while it is safe: it blinks, and is drawn in full once the time is up. */
export const safeBlink = (safeSeconds: number) =>
  safeSeconds > 0 && Math.floor(safeSeconds * blinksPerSecond) % 2 === 0 ? blinkDim : 1;

const d = survivalRules;
/** The top of the Continues slider and option, which stands for no limit. */
export const unlimitedContinues = 10;
export const survivalGroup = "Survival";
/** The survival values Edward can set in the ?tune panel while M2 is tuned. */
export const survivalParams: SliderParam[] = [
  sliderParam("lives", "Lives at the start", survivalGroup, d.lives, 1, 9, 1),
  sliderParam("safe", "Safe time after losing a life", survivalGroup, d.safeSeconds, 0.5, 5, 0.5, "s"),
  sliderParam("shotSpeed", "Enemy shot speed", survivalGroup, d.shotSpeedShare * 100, 50, 100, 5, "%"),
  sliderParam("bombs", "Bombs at the start", survivalGroup, bombRules.start, 0, bombRules.most, 1),
  sliderParam("bombDamage", "Super bomb damage", survivalGroup, bombRules.damage, 25, 200, 25),
  sliderParam(
    "continues",
    "Continues",
    survivalGroup,
    unlimitedContinues,
    0,
    unlimitedContinues,
    1,
    unlimitedAtTopUnit,
  ),
];

/** Every survival value as the game ships it. */
export const defaultSurvivalValues = (): SliderValues => sliderDefaults(survivalParams);

/** Makes the running game use these values. Only tune mode calls this. Lives and bombs apply from the next flight. */
export function applySurvivalValues(values: SliderValues) {
  survivalRules.lives = values.lives;
  survivalRules.safeSeconds = values.safe;
  survivalRules.shotSpeedShare = values.shotSpeed / 100;
  survivalRules.continues = values.continues >= unlimitedContinues ? Infinity : values.continues;
  bombRules.start = values.bombs;
  bombRules.damage = values.bombDamage;
}

/** The survival values that differ from the game's own. */
export const changedSurvivalParams = (values: SliderValues) => changedSliders(survivalParams, values);
