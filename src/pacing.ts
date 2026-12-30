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
   * From Edward's Tune run of 2026-12-30; it was 12.
   */
  crowdLimit: 8,
  /** With fewer enemy ships than this on screen for this long, a small flight of scouts is sent (src/reinforcements.ts). */
  thinSky: 2,
  thinSeconds: 1.4,
  /** The ground enemies' hit points and rate of fire, as shares of the game's own (src/ground-kinds.ts). */
  groundHp: 0.75,
  groundRate: 0.5,
};
export type PacingRules = typeof pacingRules;

/**
 * The heavy enemy types. Edward, 2026-12-29: "Let's allow two heavy enemy types at a time. This includes
 * wardens, reapers, stalkers, frigates, and raiders." Until then each heavy had the sky to itself.
 */
export type HeavyType = "warden" | "reaper" | "stalkers" | "frigate" | "raider";
export const mostHeavyTypes = 2;

/** Whether a heavy of `type` may set out with `flying` types in the sky or on their way: more of a type there is always may. */
export const heavyMayJoin = (type: HeavyType, flying: ReadonlySet<HeavyType>) =>
  flying.has(type) || flying.size < mostHeavyTypes;

/** The heavy types a roster can send, in the order they are let in when there is not room for all. */
const heavyKeys = ["stalkers", "frigate", "raider"] as const satisfies readonly (HeavyType & keyof Roster)[];

/**
 * What a pass really sends: only its carrier when `ships` are still flying, and otherwise the script's roster without
 * any heavy type that would be a third in the sky. `flying` holds the types there now and the Warden or
 * Reaper this pass brings, which always come.
 */
export function heldRoster(
  script: Roster,
  ships: number,
  flying: ReadonlySet<HeavyType> = new Set(),
  rules: PacingRules = pacingRules,
): Roster {
  // A carrier always comes: it brings a chip, which the pilot of a crowded sky needs most.
  if (ships >= rules.crowdLimit) return { ...quiet, carrier: script.carrier };
  const sky = new Set(flying);
  const roster = { ...script };
  for (const type of heavyKeys) {
    if (!roster[type]) continue;
    if (heavyMayJoin(type, sky)) sky.add(type);
    else roster[type] = false;
  }
  return roster;
}

/** The heavy types `roster` sends: on their way from the pass's start, though some set out later in it. */
export const rosterHeavies = (roster: Roster): HeavyType[] => heavyKeys.filter((type) => roster[type]);

/**
 * Whether a patrol Warden's hangar may open: not while another Warden is out. Wardens and Reapers are the route's set
 * pieces and always come; it is the other heavy types that wait for room.
 */
export const wardenMayLaunch = (wardenOut: boolean) => !wardenOut;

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
    "thinSeconds",
    "Thin sky before scouts are sent",
    pacingGroup,
    pacingRules.thinSeconds,
    0.4,
    10,
    0.2,
    "s",
  ),
  sliderParam(
    "groundHp",
    "All ground enemies' hit points, times each kind's own",
    pacingGroup,
    pacingRules.groundHp * 100,
    25,
    300,
    5,
    "%",
  ),
  sliderParam(
    "groundRate",
    "All ground enemies' rate of fire, times each kind's own",
    pacingGroup,
    pacingRules.groundRate * 100,
    25,
    200,
    5,
    "%",
  ),
];

/** The pacing rules as the game ships them. */
export const defaultPacingValues = (): SliderValues => sliderDefaults(pacingParams);

/** Makes the running game use these values, from the next pass on. Only tune mode calls this. */
export function applyPacingValues(values: SliderValues) {
  pacingRules.crowdLimit = values.crowdLimit;
  pacingRules.thinSky = values.thinSky;
  pacingRules.thinSeconds = values.thinSeconds;
  pacingRules.groundHp = values.groundHp / 100;
  pacingRules.groundRate = values.groundRate / 100;
}

/** The pacing values that differ from the game's own. */
export const changedPacingParams = (values: SliderValues) => changedSliders(pacingParams, values);
