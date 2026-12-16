// The enemy behavior values Edward can change in the ?tune panel, the same sliders as the enemy
// behavior tool (tools/enemy-behavior). Enemies move here one kind at a time as their rules leave
// src/main.ts; size and speed stay in the panel's own width and speed groups.
import { changedSliders, sliderDefaults, type SliderValues } from "./slider-param";
import { reaperParams, reaperRules, reaperRulesFrom } from "./reaper";
import { bastionParams, bastionRules, bastionRulesFrom } from "./bastion";
import { patrolParams, patrolRules, patrolRulesFrom } from "./patrol-warden";
import { superWardenParams, superWardenRules, superWardenRulesFrom } from "./super-warden";
import { scoutParams, scoutRules, scoutRulesFrom } from "./scout";
import { carrierParams, carrierRules, carrierRulesFrom } from "./carrier";
import { frigateParams, frigateRules, frigateRulesFrom } from "./frigate";
import { raiderParams, raiderRules, raiderRulesFrom } from "./raider";
import { stalkerParams, stalkerRules, stalkerRulesFrom } from "./stalker";
import { strikerParams, strikerRules, strikerRulesFrom } from "./striker";

export type EnemyBehaviorId =
  "scout" | "raider" | "carrier" | "frigate" | "striker" | "stalker" | "reaper" | "bastion" | "patrol" | "boss";
export const enemyBehaviorIds: EnemyBehaviorId[] = [
  "scout",
  "raider",
  "carrier",
  "frigate",
  "striker",
  "stalker",
  "reaper",
  "bastion",
  "patrol",
  "boss",
];
export const enemyBehaviorParams = {
  raider: raiderParams,
  scout: scoutParams,
  carrier: carrierParams,
  frigate: frigateParams,
  striker: strikerParams,
  stalker: stalkerParams,
  reaper: reaperParams,
  bastion: bastionParams,
  patrol: patrolParams,
  boss: superWardenParams,
};
export const enemyBehaviorNames: Record<EnemyBehaviorId, string> = {
  raider: "Raider",
  scout: "Scout flights",
  carrier: "Carrier",
  frigate: "Frigate",
  striker: "Striker squadron",
  stalker: "Stalkers",
  reaper: "Reapers",
  bastion: "Roof guns",
  patrol: "Warden patrol",
  boss: "Super Warden",
};

/** Every enemy behavior value as the game ships it. */
export const defaultEnemyValues = (): Record<EnemyBehaviorId, SliderValues> => ({
  raider: sliderDefaults(raiderParams),
  scout: sliderDefaults(scoutParams),
  carrier: sliderDefaults(carrierParams),
  frigate: sliderDefaults(frigateParams),
  striker: sliderDefaults(strikerParams),
  stalker: sliderDefaults(stalkerParams),
  reaper: sliderDefaults(reaperParams),
  bastion: sliderDefaults(bastionParams),
  patrol: sliderDefaults(patrolParams),
  boss: sliderDefaults(superWardenParams),
});

/**
 * Makes the game use these values by writing them onto the rule objects it reads. Tune mode calls
 * this once as the page loads, before the flight starts, so a wave never changes size mid-flight.
 */
export function applyEnemyValues(values: Record<EnemyBehaviorId, SliderValues>) {
  Object.assign(raiderRules, raiderRulesFrom(values.raider));
  Object.assign(scoutRules, scoutRulesFrom(values.scout));
  Object.assign(carrierRules, carrierRulesFrom(values.carrier));
  Object.assign(frigateRules, frigateRulesFrom(values.frigate));
  Object.assign(strikerRules, strikerRulesFrom(values.striker));
  Object.assign(stalkerRules, stalkerRulesFrom(values.stalker));
  Object.assign(reaperRules, reaperRulesFrom(values.reaper));
  Object.assign(bastionRules, bastionRulesFrom(values.bastion));
  Object.assign(patrolRules, patrolRulesFrom(values.patrol));
  Object.assign(superWardenRules, superWardenRulesFrom(values.boss));
}

/** The values of one enemy that differ from the game's own. */
export const changedEnemyParams = (enemy: EnemyBehaviorId, values: SliderValues) =>
  changedSliders(enemyBehaviorParams[enemy], values);
