// Rules for what the pass script (src/encounters.ts) cannot see: what is still flying when a pass
// begins. The script spaces enemies out for a pilot who clears each pass. One who does not would get
// the next pass on top of the last, and a heavy that outlives its pass would meet the next heavy
// (issue #203; Edward, 2026-12-28: "The key is going to be spacing things out more").
import { quiet, type Roster } from "./encounters";
import { changedSliders, sliderDefaults, sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const pacingRules = {
  /**
   * A pass sends nothing new if this many ships are still flying as it begins. Scouts mostly leave within
   * their own pass, so what counts here is what lingers: frigates, carriers, strikers, stalkers and heavies.
   * A first guess, for Edward's flights to correct.
   */
  crowdLimit: 12,
  /** With fewer enemy ships than this on screen for this long, a small flight of scouts is sent (src/reinforcements.ts). */
  thinSky: 3,
  quietSeconds: 1,
  /** The ground enemies' hit points and rate of fire, as shares of the game's own (src/ground-kinds.ts). */
  groundHp: 1,
  groundRate: 1,
  /**
   * A Reaper has the sky to itself for this long after it arrives. One the pilot has not shot down by
   * then no longer keeps a Warden's hangar shut: a Reaper never leaves, so it would keep it shut for good.
   */
  heavyMomentSeconds: 30,
};
export type PacingRules = typeof pacingRules;

/** The district where heavies may share the sky: the finale (Edward, 2026-12-28: "Let them overlap here"). */
export const overlapDistrict = "crown";

/** What a pass really sends: the script's roster, or nothing when `ships` are still flying. */
export function heldRoster(script: Roster, ships: number, rules: PacingRules = pacingRules): Roster {
  return ships >= rules.crowdLimit ? quiet : script;
}

/** Whether a Reaper that arrived `secondsOut` ago still has its moment. */
export const reaperHasItsMoment = (secondsOut: number, rules: PacingRules = pacingRules) =>
  secondsOut >= 0 && secondsOut < rules.heavyMomentSeconds;

/**
 * Whether a patrol Warden's hangar may open: not while another Warden is out, and not during a Reaper's
 * moment, so each heavy has its entrance to itself. In the overlap district only another Warden holds it.
 */
export function wardenMayLaunch(wardenOut: boolean, reaperMoment: boolean, district: string): boolean {
  return !wardenOut && (!reaperMoment || district === overlapDistrict);
}

export const pacingGroup = "Pacing";
export const pacingParams: SliderParam[] = [
  sliderParam(
    "crowdLimit",
    "Ships flying that hold the next pass back",
    pacingGroup,
    pacingRules.crowdLimit,
    4,
    30,
    1,
    "",
  ),
  sliderParam("thinSky", "Ships below which the sky is thin", pacingGroup, pacingRules.thinSky, 1, 12, 1, ""),
  sliderParam(
    "quietSeconds",
    "Thin sky before scouts are sent",
    pacingGroup,
    pacingRules.quietSeconds,
    0.4,
    10,
    0.2,
    "s",
  ),
  sliderParam("groundHp", "Ground enemies' hit points", pacingGroup, pacingRules.groundHp * 100, 25, 300, 5, "%"),
  sliderParam("groundRate", "Ground enemies' rate of fire", pacingGroup, pacingRules.groundRate * 100, 25, 200, 5, "%"),
];

/** The pacing rules as the game ships them. */
export const defaultPacingValues = (): SliderValues => sliderDefaults(pacingParams);

/** Makes the running game use these values, from the next pass on. Only tune mode calls this. */
export function applyPacingValues(values: SliderValues) {
  pacingRules.crowdLimit = values.crowdLimit;
  pacingRules.thinSky = values.thinSky;
  pacingRules.quietSeconds = values.quietSeconds;
  pacingRules.groundHp = values.groundHp / 100;
  pacingRules.groundRate = values.groundRate / 100;
}

/** The pacing values that differ from the game's own. */
export const changedPacingParams = (values: SliderValues) => changedSliders(pacingParams, values);
