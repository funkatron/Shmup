// The fighter's cannon: shared by the game and the weapons tool (tools/weapons).
// Rate, twin gap, pod distance and streak length are from Edward's weapons tool paste, build 3881d80
// (2026-12-16, agents/log.md); the rest are from his earlier paste, build 9a18a99. The nose offset moved out
// with the larger fighter on 2026-12-15 and is not his number.
import { playfieldWidth } from "./resolution";
import { maxWeaponLevel } from "./rules";

export const cannonRules = {
  /** Bolts fired each second while the cannon is held. */
  shotsPerSecond: 8,
  /** Bolt speed in pixels per second. */
  speed: 1500,
  /** Damage per bolt. */
  damage: 1,
  /** Angle between the outermost bolts when several barrels fire. */
  fanDegrees: 10,
  /** Gap between the twin nose barrels at the top cannon level. */
  twinGap: 5,
  /** The nose barrels sit this far above the fighter's centre. */
  noseOffset: 28,
  /** Wing pods sit this far to either side of the fighter's centre. */
  podSpread: 10,
  /** Wing pods sit this far below the fighter's centre. */
  podDrop: 3,
  /** Pod barrels sit this far above the pod's centre. */
  podMuzzle: 9,
  /** Length of a bolt's drawn streak. */
  boltLength: 20,
};
export type CannonRules = typeof cannonRules;

type Point = { x: number; y: number };
const podMargin = 4;

/** Where the wing pod on `side` (1 right, -1 left) sits, kept on the playfield. */
export function cannonPod(ship: Point, side: 1 | -1, rules: CannonRules = cannonRules): Point {
  const x = Math.min(playfieldWidth - podMargin, Math.max(podMargin, ship.x + side * rules.podSpread));
  return { x, y: ship.y + rules.podDrop };
}

/** The pods a cannon level carries: the right pod from level 2, the left from level 3. */
export function cannonPods(level: number, ship: Point, rules: CannonRules = cannonRules): Point[] {
  return ([1, -1] as const).filter((_, index) => level >= index + 2).map((side) => cannonPod(ship, side, rules));
}

/** The bolts one shot fires, left to right, from the nose barrels and the pods shown. */
export function cannonVolley(level: number, ship: Point, pods: readonly Point[], rules: CannonRules = cannonRules) {
  const half = rules.twinGap / 2;
  const barrels = (level >= maxWeaponLevel ? [-half, half] : [0]).map((offset) => ({
    x: ship.x + offset,
    y: ship.y - rules.noseOffset,
  }));
  for (const pod of pods) barrels.push({ x: pod.x, y: pod.y - rules.podMuzzle });
  barrels.sort((a, b) => a.x - b.x);
  const fan = (rules.fanDegrees * Math.PI) / 180;
  return barrels.map((barrel, i) => ({
    ...barrel,
    angle: barrels.length === 1 ? 0 : (i / (barrels.length - 1) - 0.5) * fan,
  }));
}

/** A volley is due once the cooldown has run down to within this of zero. */
const cooldownSlack = 0.000001;

/** The cannon's trigger between frames: seconds until it may fire, and a press still waiting to fire. */
export type CannonTrigger = { cooldown: number; queued: boolean };
export const restedCannon: CannonTrigger = { cooldown: 0, queued: false };

/**
 * One step of the cannon's trigger: its state after `seconds`, and whether a volley fires.
 * The cooldown keeps running while the button is up, so tapping cannot beat the held rate. A press
 * made during the cooldown is remembered and fires when the cooldown ends, even if the button is
 * already up, so a quick tap is never lost. A rested cannon fires on the frame the button goes down.
 * A late frame's remainder carries over, so the rate holds on average.
 */
export function cannonTrigger(
  trigger: CannonTrigger,
  held: boolean,
  seconds: number,
  rules: CannonRules = cannonRules,
): CannonTrigger & { fires: boolean } {
  const wanted = held || trigger.queued;
  if (!wanted) return { cooldown: Math.max(0, trigger.cooldown - seconds), queued: false, fires: false };
  const rested = trigger.cooldown > 0 ? trigger.cooldown - seconds : trigger.cooldown;
  const fires = rested <= cooldownSlack;
  return { cooldown: fires ? rested + 1 / rules.shotsPerSecond : rested, queued: !fires, fires };
}
