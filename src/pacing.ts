// Two rules for what the pass script (src/encounters.ts) cannot see: what is still flying when a pass
// begins. The script spaces enemies out for a pilot who clears each pass. One who does not would get
// the next pass on top of the last, and a heavy that outlives its pass would meet the next heavy
// (issue #203; Edward, 2026-12-28: "The key is going to be spacing things out more").
import { quiet, type Roster } from "./encounters";
import { changedSliders, sliderDefaults, sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const pacingRules = {
  /**
   * A pass sends nothing new if this many ships are still flying as it begins. A full scout pass is 20
   * ships, so a pilot who shot few of them gets one quiet pass to catch up.
   */
  crowdLimit: 12,
};
export type PacingRules = typeof pacingRules;

/** The district where heavies may share the sky: the finale (Edward, 2026-12-28: "Let them overlap here"). */
export const overlapDistrict = "crown";

/** What a pass really sends: the script's roster, or nothing when `ships` are still flying. */
export function heldRoster(script: Roster, ships: number, rules: PacingRules = pacingRules): Roster {
  return ships >= rules.crowdLimit ? quiet : script;
}

/**
 * Whether a patrol Warden's hangar may open: not while another Warden is out, and not while a Reaper
 * is flying, so each heavy has the sky to itself. In the overlap district only another Warden holds it.
 */
export function wardenMayLaunch(wardenOut: boolean, reaperOut: boolean, district: string): boolean {
  return !wardenOut && (!reaperOut || district === overlapDistrict);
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
];

/** The pacing rules as the game ships them. */
export const defaultPacingValues = (): SliderValues => sliderDefaults(pacingParams);

/** Makes the running game use these values, from the next pass on. Only tune mode calls this. */
export function applyPacingValues(values: SliderValues) {
  pacingRules.crowdLimit = values.crowdLimit;
}

/** The pacing values that differ from the game's own. */
export const changedPacingParams = (values: SliderValues) => changedSliders(pacingParams, values);
