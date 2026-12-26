// The fighter values Edward can trial in the ?tune panel (M1 piece 8): how near an enemy shot must
// pass to hit, and how the fighter changes speed. Normal play always flies the defaults: a 16 px hit
// radius and three gears. Hold to slow stays here as the other speed control he tried.
import { fighterShotRadius } from "./fighter-shape";
import { changedSliders, sliderDefaults, sliderParam, type SliderParam, type SliderValues } from "./slider-param";

/** What `speedControl` means. */
export const speedControls = { off: 0, gears: 1, holdToSlow: 2 } as const;

export const fighterRules = {
  /** Enemy shots and missiles hit the fighter within this distance of its centre, in playfield pixels. */
  shotRadius: fighterShotRadius,
  /** One of `speedControls`. Gears since 2026-12-26: Edward chose them over hold to slow and asked for them in every flight. */
  speedControl: speedControls.gears as number,
  /** Speed while slow is held, as a share of the fighter's own. */
  slowShare: 0.5,
  /** The gears either side of the fighter's own speed, in playfield pixels per second. */
  gearLow: 170,
  gearHigh: 280,
};
export type FighterRules = typeof fighterRules;

const d = fighterRules;
export const fighterParams: SliderParam[] = [
  sliderParam("shotRadius", "Enemy shots hit within", "Fairness", d.shotRadius, 2, 16, 1, "px"),
  // Saved as "speedControl" while gears were a trial. The new key leaves that behind, so a saved "off" cannot hide them.
  sliderParam("speedMode", "Speed control: 0 off, 1 gears, 2 hold to slow", "Speed", d.speedControl, 0, 2, 1),
  sliderParam("slow", "Speed while slow is held", "Speed", d.slowShare * 100, 25, 90, 5, "%"),
  sliderParam("gearLow", "Low gear", "Speed", d.gearLow, 90, 200, 10, "px/s"),
  sliderParam("gearHigh", "High gear", "Speed", d.gearHigh, 220, 360, 10, "px/s"),
];

/** Every fighter value as the game ships it. */
export const defaultFighterValues = (): SliderValues => sliderDefaults(fighterParams);

export const fighterRulesFrom = (v: SliderValues): FighterRules => ({
  shotRadius: v.shotRadius,
  speedControl: v.speedMode,
  slowShare: v.slow / 100,
  gearLow: v.gearLow,
  gearHigh: v.gearHigh,
});

/** Makes the running game use these values. Only tune mode calls this, as with the weapons. */
export function applyFighterValues(values: SliderValues) {
  Object.assign(fighterRules, fighterRulesFrom(values));
}

/** The fighter values that differ from the game's own. */
export const changedFighterParams = (values: SliderValues) => changedSliders(fighterParams, values);
