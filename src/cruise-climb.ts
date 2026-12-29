// A cruise missile's launch from a silo: it climbs nose up toward the camera, growing as it nears the height
// the fighter flies at, tips over at the top of the screen, and starts its dive nose down (Edward,
// 2026-12-29). Until the dive it is below the fight: nothing can hit it and it hurts nothing.
type Point = { x: number; y: number };

export const climbRules = {
  /** Seconds from leaving the silo to starting the dive. */
  seconds: 0.9,
  /** The share of that spent climbing straight, before it tips over. */
  straight: 0.5,
  /** Its size as it leaves the silo, beside its size in flight. */
  startSize: 0.42,
  /** Where every dive starts, from the top of the playfield. */
  diveY: 42,
  /** Seconds into the dive to reach full speed. */
  gatherSeconds: 0.35,
};
/** The least of its length that shows as it points straight at the camera. */
const endOn = 0.3;

/** How a climbing missile is drawn: where, how large, how much of its length shows, and which way its nose points. */
export type ClimbPose = Point & { size: number; length: number; noseUp: boolean };

/** The pose `age` seconds after leaving a silo at `from`, on the way to a dive from `x`. */
export function climbPose(from: Point, x: number, age: number): ClimbPose {
  const { seconds, straight, startSize, diveY } = climbRules;
  const share = Math.max(0, Math.min(1, age / seconds));
  const risen = 1 - (1 - share) ** 2;
  const pitch = Math.max(0, (share - straight) / (1 - straight)) * Math.PI;
  return {
    x: from.x + (x - from.x) * risen,
    y: from.y + (diveY - from.y) * risen,
    size: startSize + (1 - startSize) * risen,
    length: Math.max(endOn, Math.abs(Math.cos(pitch))),
    noseUp: pitch < Math.PI / 2,
  };
}

/** The share of its speed a missile has `age` seconds into its dive. */
export const gathered = (age: number) => Math.min(1, age / climbRules.gatherSeconds);
