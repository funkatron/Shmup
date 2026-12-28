// The fighter values Edward can trial in the ?tune panel (M1 piece 8): how near an enemy shot must
// pass to hit, and the speeds of its low and high gears. Normal play always flies the defaults.
import { fighterShotRadius } from "./fighter-shape";
import { changedSliders, sliderDefaults, sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const fighterRules = {
  /** Enemy shots and missiles hit the fighter within this distance of its centre, in playfield pixels. */
  shotRadius: fighterShotRadius,
  /** The gears either side of the fighter's own speed, in playfield pixels per second. */
  gearLow: 170,
  gearHigh: 280,
};
export type FighterRules = typeof fighterRules;

const d = fighterRules;
export const fighterParams: SliderParam[] = [
  sliderParam("shotRadius", "Enemy shots hit within", "Fairness", d.shotRadius, 2, 16, 1, "px"),
  sliderParam("gearLow", "Low gear", "Speed", d.gearLow, 90, 200, 10, "px/s"),
  sliderParam("gearHigh", "High gear", "Speed", d.gearHigh, 220, 360, 10, "px/s"),
];

/** Every fighter value as the game ships it. */
export const defaultFighterValues = (): SliderValues => sliderDefaults(fighterParams);

export const fighterRulesFrom = (v: SliderValues): FighterRules => ({
  shotRadius: v.shotRadius,
  gearLow: v.gearLow,
  gearHigh: v.gearHigh,
});

/** Makes the running game use these values. Only tune mode calls this, as with the weapons. */
export function applyFighterValues(values: SliderValues) {
  Object.assign(fighterRules, fighterRulesFrom(values));
}

/** The fighter values that differ from the game's own. */
export const changedFighterParams = (values: SliderValues) => changedSliders(fighterParams, values);
