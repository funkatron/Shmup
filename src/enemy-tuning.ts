// The enemy behavior values Edward can change in the ?tune panel, the same sliders as the enemy
// behavior tool (tools/enemy-behavior). Enemies move here one kind at a time as their rules leave
// src/main.ts; size and speed stay in the panel's own width and speed groups.
import { changedSliders, sliderDefaults, type SliderValues } from "./slider-param";
import { frigateParams, frigateRules, frigateRulesFrom } from "./frigate";
import { raiderParams, raiderRules, raiderRulesFrom } from "./raider";
import { stalkerParams, stalkerRules, stalkerRulesFrom } from "./stalker";
import { strikerParams, strikerRules, strikerRulesFrom } from "./striker";

export type EnemyBehaviorId = "raider" | "frigate" | "striker" | "stalker";
export const enemyBehaviorIds: EnemyBehaviorId[] = ["raider", "frigate", "striker", "stalker"];
export const enemyBehaviorParams = {
  raider: raiderParams,
  frigate: frigateParams,
  striker: strikerParams,
  stalker: stalkerParams,
};
export const enemyBehaviorNames: Record<EnemyBehaviorId, string> = {
  raider: "Raider",
  frigate: "Frigate",
  striker: "Striker squadron",
  stalker: "Stalkers",
};

/** Every enemy behavior value as the game ships it. */
export const defaultEnemyValues = (): Record<EnemyBehaviorId, SliderValues> => ({
  raider: sliderDefaults(raiderParams),
  frigate: sliderDefaults(frigateParams),
  striker: sliderDefaults(strikerParams),
  stalker: sliderDefaults(stalkerParams),
});

/**
 * Makes the game use these values by writing them onto the rule objects it reads. Tune mode calls
 * this once as the page loads, before the flight starts, so a wave never changes size mid-flight.
 */
export function applyEnemyValues(values: Record<EnemyBehaviorId, SliderValues>) {
  Object.assign(raiderRules, raiderRulesFrom(values.raider));
  Object.assign(frigateRules, frigateRulesFrom(values.frigate));
  Object.assign(strikerRules, strikerRulesFrom(values.striker));
  Object.assign(stalkerRules, stalkerRulesFrom(values.stalker));
}

/** The values of one enemy that differ from the game's own. */
export const changedEnemyParams = (enemy: EnemyBehaviorId, values: SliderValues) =>
  changedSliders(enemyBehaviorParams[enemy], values);
