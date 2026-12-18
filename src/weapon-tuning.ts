// The weapon values Edward can change: one list of sliders shared by the weapons tool (tools/weapons)
// and the game's ?tune panel, so both offer the same properties with the same ranges and wording.
import { cannonRules, type CannonRules } from "./cannon-fire";
import { droneRules, type DroneRules } from "./drone-fire";
import { missileRules, type MissileRules } from "./missile-flight";
import { playfieldHeight } from "./resolution";
import {
  changedSliders,
  onOffUnit,
  sliderDefaults,
  sliderParam,
  sliderValueText,
  type SliderParam,
  type SliderValues,
} from "./slider-param";

export type WeaponId = "missiles" | "cannon" | "drones";
export type WeaponValues = SliderValues;
export type WeaponParam = SliderParam;
const param = sliderParam;

const m = missileRules;
const missileParams: WeaponParam[] = [
  param("cooldown", "Time between volleys", "Volley", m.cooldownSeconds, 0.2, 3, 0.02, "s"),
  param("count1", "Missiles in a volley at level 1", "Volley", m.volleyCounts[0], 1, 12, 1),
  param("count2", "Missiles in a volley at level 2", "Volley", m.volleyCounts[1], 1, 12, 1),
  param("count3", "Missiles in a volley at level 3", "Volley", m.volleyCounts[2], 1, 12, 1),
  param("count4", "Missiles in a volley at level 4", "Volley", m.volleyCounts[3], 1, 12, 1),
  param("fireOnLock", "Fire by itself while a lock is held", "Volley", m.fireOnLock ? 1 : 0, 0, 1, 1, onOffUnit),
  param(
    "spread",
    "Spread of the fan at the largest volley (smaller volleys fire its middle)",
    "Volley",
    m.spreadDegrees,
    0,
    180,
    5,
    "°",
  ),
  param("spacing", "Gap between missile rails under the wing", "Volley", m.railSpacing, 0, 20, 1, "px"),
  param("ignition", "Ignition time before leaving the fighter", "Flight", m.ignitionSeconds, 0, 1, 0.02, "s"),
  param("speed", "Full speed", "Flight", m.speed, 100, 1000, 10, "px/s"),
  param("launchShare", "Speed on leaving the fighter", "Flight", m.launchSpeedShare * 100, 0, 100, 5, "%"),
  param("acceleration", "Time to reach full speed", "Flight", m.accelerationSeconds, 0, 1.5, 0.02, "s"),
  param("lifetime", "Burns out after", "Flight", m.lifetimeSeconds, 0.5, 6, 0.01, "s"),
  param("homingDelay", "Straight flight before homing", "Homing", m.homingDelaySeconds, 0, 1.5, 0.02, "s"),
  param("turn", "Turn rate", "Homing", m.turnDegreesPerSecond, 0, 720, 10, "°/s"),
  param(
    "straightenDelay",
    "Fan flight before straightening",
    "Without a lock",
    m.straightenDelaySeconds,
    0,
    2,
    0.05,
    "s",
  ),
  param(
    "straighten",
    "Straightening turn rate (0 keeps the fan)",
    "Without a lock",
    m.straightenDegreesPerSecond,
    0,
    720,
    10,
    "°/s",
  ),
  param("damage", "Damage per missile", "Damage", m.damage, 1, 20, 1),
  param("trail", "Trail length", "Exhaust", m.trailSeconds, 0, 3, 0.1, "s"),
  param("plume", "Plume length", "Exhaust", m.plumeLength, 4, 40, 1, "px"),
  param("boost", "Extra plume at ignition", "Exhaust", m.ignitionBoost * 100, 0, 400, 10, "%"),
  param("boostFade", "Time for the plume to settle", "Exhaust", m.boostFadeSeconds, 0, 1.5, 0.05, "s"),
];
const c = cannonRules;
const cannonParams: WeaponParam[] = [
  param("rate", "Bolts a second from each barrel", "Fire", c.shotsPerSecond, 1, 20, 1, "/s"),
  param("speed", "Bolt speed", "Fire", c.speed, 300, 2400, 50, "px/s"),
  param("damage", "Damage per bolt", "Damage", c.damage, 1, 10, 1),
  param("fan", "Spread between the outer bolts", "Barrels", c.fanDegrees, 0, 45, 0.5, "°"),
  param("twinGap", "Gap between the twin nose barrels (level 4)", "Barrels", c.twinGap, 0, 30, 1, "px"),
  param("podSpread", "Wing pod distance from the fighter", "Barrels", c.podSpread, 6, 40, 1, "px"),
  param("length", "Bolt streak length", "Look", c.boltLength, 6, 80, 1, "px"),
];
const d = droneRules;
const droneParams: WeaponParam[] = [
  param("volley", "Time between drone volleys", "Fire", d.volleySeconds, 0.2, 3, 0.05, "s"),
  param("speed", "Beam speed", "Fire", d.speedShare * playfieldHeight, 240, 2880, 24, "px/s"),
  param("length", "Beam length", "Fire", d.lengthShare * playfieldHeight, 48, 480, 12, "px"),
  param("damage", "Damage to each enemy a beam passes through", "Damage", d.damage, 1, 10, 1),
  param("guardRadius", "Guard circle radius, from the fighter's centre", "Defensive", d.guardRadius, 20, 180, 1, "px"),
  param("guardVolley", "Time between Defensive volleys", "Defensive", d.guardVolleySeconds, 0.05, 1, 0.025, "s"),
  param(
    "guardBeam",
    "Defensive beam size, against a normal beam",
    "Defensive",
    d.guardBeamScale * 100,
    10,
    100,
    5,
    "%",
  ),
  param("guardTurn", "Defensive turn speed, times the normal speed", "Defensive", d.guardTurnScale, 1, 6, 0.5, "×"),
  param("ramRadius", "Ram shots nearer the fighter's centre than", "Defensive", d.ramRadius, 16, 80, 1, "px"),
  param("ramSpeed", "Ram speed", "Defensive", d.ramSpeed, 300, 3000, 50, "px/s"),
];

export const weaponIds: WeaponId[] = ["missiles", "cannon", "drones"];
export const weaponParams: Record<WeaponId, WeaponParam[]> = {
  missiles: missileParams,
  cannon: cannonParams,
  drones: droneParams,
};

/** Every weapon value as the game ships it. */
export const defaultWeaponValues = (): Record<WeaponId, WeaponValues> => ({
  missiles: sliderDefaults(missileParams),
  cannon: sliderDefaults(cannonParams),
  drones: sliderDefaults(droneParams),
});

export const missileRulesFrom = (v: WeaponValues): MissileRules => ({
  cooldownSeconds: v.cooldown,
  volleyCounts: [v.count1, v.count2, v.count3, v.count4],
  spreadDegrees: v.spread,
  fireOnLock: v.fireOnLock === 1,
  railSpacing: v.spacing,
  ignitionSeconds: v.ignition,
  speed: v.speed,
  launchSpeedShare: v.launchShare / 100,
  accelerationSeconds: v.acceleration,
  homingDelaySeconds: v.homingDelay,
  turnDegreesPerSecond: v.turn,
  straightenDelaySeconds: v.straightenDelay,
  straightenDegreesPerSecond: v.straighten,
  lifetimeSeconds: v.lifetime,
  damage: v.damage,
  trailSeconds: v.trail,
  plumeLength: v.plume,
  ignitionBoost: v.boost / 100,
  boostFadeSeconds: v.boostFade,
});
export const cannonRulesFrom = (v: WeaponValues): CannonRules => ({
  ...cannonRules,
  shotsPerSecond: v.rate,
  speed: v.speed,
  damage: v.damage,
  fanDegrees: v.fan,
  twinGap: v.twinGap,
  podSpread: v.podSpread,
  boltLength: v.length,
});
export const droneRulesFrom = (v: WeaponValues): DroneRules => ({
  volleySeconds: v.volley,
  speedShare: v.speed / playfieldHeight,
  lengthShare: v.length / playfieldHeight,
  damage: v.damage,
  guardRadius: v.guardRadius,
  guardVolleySeconds: v.guardVolley,
  guardBeamScale: v.guardBeam / 100,
  guardTurnScale: v.guardTurn,
  ramRadius: v.ramRadius,
  ramSpeed: v.ramSpeed,
});

/**
 * Makes the running game use these values, by writing them onto the rule objects it reads each
 * frame. Only tune mode calls this, so normal play always flies the shipped numbers.
 */
export function applyWeaponValues(values: Record<WeaponId, WeaponValues>) {
  Object.assign(missileRules, missileRulesFrom(values.missiles));
  Object.assign(cannonRules, cannonRulesFrom(values.cannon));
  Object.assign(droneRules, droneRulesFrom(values.drones));
}

/** A value as shown beside its slider and in copied text: "8/s", "41 px", "On". */
export const weaponValueText = sliderValueText;

/** The values of one weapon that differ from the game's own. */
export const changedWeaponParams = (weapon: WeaponId, values: WeaponValues) =>
  changedSliders(weaponParams[weapon], values);
