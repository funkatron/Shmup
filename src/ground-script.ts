// Which ground enemies come up the street, where and when, written by hand like the pass script
// (src/encounters.ts). Edward, 2026-12-29: a steady background, a few in almost every pass, and real pressure.
// agents/ground-enemies-plan.md has his answers and the rules held to here.
import { trainCarSpacing } from "./ground-art";
import { reaperArrivals } from "./encounters";
import { districtStarts, passSeconds, route, routeCurtains, routeSeconds } from "./meridian";
import { batteryY, siloTimes } from "./missile-silos";
import { hangarTimes } from "./patrol-hangar";
import { cityScrollSpeed } from "./scenery";

export type GroundKind = "flak" | "tank" | "sam" | "gunboat" | "engine" | "guns" | "cannon";
/** What a line of the script sends: one unit, or the armoured train and its four cars. */
type Sent = Exclude<GroundKind, "engine" | "guns" | "cannon"> | "train";
type DistrictId = (typeof route)[number]["id"];
/** Pass within the district, seconds into it that the unit appears, its kind, and its place across the street from the middle. */
type GroundLine = readonly [pass: number, beat: number, sent: Sent, x: number];

export const groundScript: Record<DistrictId, readonly GroundLine[]> = {
  // The opening district meets them one at a time until its last passes.
  port: [
    [2, 1, "flak", -150],
    [3, 3, "gunboat", -34],
    [4, 3, "flak", 150],
    [5, 3, "gunboat", 36],
    [6, 3, "flak", -150],
    [7, 3, "gunboat", 10],
    [8, 2, "flak", 150],
    [9, 0, "gunboat", -36],
    [9, 1.5, "gunboat", 34],
    [10, 1, "flak", -150],
    [10, 6, "flak", 150],
    [11, 3, "flak", -150],
  ],
  yard: [
    [1, 0, "flak", -152],
    [1, 6, "flak", 152],
    [2, 3.5, "flak", -152],
    [2, 7, "flak", 152],
    [3, 0.5, "sam", 0],
    [3, 3, "flak", -152],
    [5, 6, "flak", 152],
    [5, 8, "flak", -152],
    [6, 1, "train", -12],
    [7, 1.5, "flak", 152],
    [7, 4, "flak", -152],
  ],
  // The valley has its roof guns.
  valley: [],
  reactor: [
    [1, 6, "flak", -110],
    [1, 7.5, "sam", 10],
    [2, 6, "tank", -34],
    [2, 6, "tank", 34],
    [3, 0, "flak", -110],
    [3, 5, "tank", 0],
    [5, 6, "flak", -110],
    [5, 7.5, "sam", -10],
    [6, 1, "flak", 110],
    [6, 6.5, "tank", -34],
    [6, 6.5, "tank", 34],
    [6, 7, "flak", -110],
    [7, 5.5, "tank", -36],
    [7, 5.5, "tank", 36],
    [7, 6, "flak", 110],
  ],
  crown: [
    [1, 6, "flak", -102],
    [1, 7.5, "flak", 102],
    [2, 0, "tank", -32],
    [2, 0, "tank", 32],
    [2, 6, "flak", -102],
    [2, 6.5, "sam", 0],
    [3, 2, "flak", 102],
    [3, 5.5, "tank", 0],
    [5, 6, "sam", 0],
    [5, 6, "flak", -102],
    [5, 7.5, "flak", 102],
    [6, 6, "flak", 102],
    [6, 7, "flak", -102],
    [7, 1, "flak", 102],
  ],
};

/** One ground enemy of the route: when it appears, in route seconds. */
export type GroundEntry = {
  time: number;
  kind: GroundKind;
  x: number;
  /** World units behind where a unit usually appears, and the train it belongs to, for the cars of one. */
  behind?: number;
  train?: number;
};

const trainCars = ["engine", "guns", "cannon", "guns"] as const;
const units = (time: number, sent: Sent, x: number): GroundEntry[] =>
  sent === "train"
    ? trainCars.map((kind, car) => ({ time, kind, x, behind: car * trainCarSpacing, train: time }))
    : [{ time, kind: sent, x }];

export const groundEntries: readonly GroundEntry[] = districtStarts
  .flatMap(({ id, time }) =>
    groundScript[id].flatMap(([pass, beat, sent, x]) => units(time + pass * passSeconds + beat, sent, x)),
  )
  .sort((a, b) => a.time - b.time);

/** Where a unit's middle appears, in world units down the street: out of sight above the screen. */
export const groundEntryY = -360;
/** How fast each kind drives toward the pilot, in world units a second, on top of the street's own scroll. */
export const groundDrive: Record<GroundKind, number> = {
  flak: 0,
  tank: 12,
  sam: 18,
  gunboat: 10,
  engine: 8,
  guns: 8,
  cannon: 8,
};

/** A curtain keeps its moment: ground guns start no volley from its silos' warning until this long after its beat. */
const curtainTruceSeconds = 3;
export const groundTruce = (elapsed: number) =>
  routeCurtains.some(({ time }) => elapsed > time - siloTimes.warn && elapsed < time + curtainTruceSeconds);

/** None appears this long before a heavy's pass, or before this long into it. */
const entrance = { before: 4, after: hangarTimes.launch + 2 };
/** The last appears at least this long before the Super Warden. */
const lastCallSeconds = 8;

/** Nothing on the ground comes nearer than this, middle to middle, to a silo battery, in world units. */
const batteryRoom = 56;
/** The longest a unit takes to pass the foot of the screen, stopped all the way; a train's cars follow it down. */
const onScreenSeconds = 10;

/** Whether a unit would cover the silos of a curtain while both are in sight. */
function meetsBattery({ time, kind, behind = 0 }: GroundEntry) {
  return routeCurtains.some((curtain) =>
    // It may drive all the way or, like a SAM vehicle that stops, hardly at all.
    [0, groundDrive[kind]].some((drive) => {
      const ahead = (age: number) =>
        groundEntryY - behind + (cityScrollSpeed + drive) * age - batteryY(time + age - curtain.time);
      const [first, last] = [ahead(0), ahead(onScreenSeconds + behind / (cityScrollSpeed + drive))];
      return Math.sign(first) !== Math.sign(last) || Math.min(Math.abs(first), Math.abs(last)) < batteryRoom;
    }),
  );
}

/** What is wrong with the script, one message for each fault; empty when it is sound. */
export function groundScriptProblems(entries: readonly GroundEntry[] = groundEntries): string[] {
  const heavies = [
    ...route.flatMap((section, pass) => (section.patrol ? [pass * passSeconds] : [])),
    ...reaperArrivals().map(({ time }) => time),
  ];
  return entries.flatMap((entry) => {
    const { time, kind, x } = entry;
    const faults: string[] = [];
    if (meetsBattery(entry)) faults.push(`${kind} at ${time} s covers a silo battery`);
    if (heavies.some((start) => time > start - entrance.before && time < start + entrance.after))
      faults.push(`${kind} at ${time} s comes into a heavy's entrance`);
    if (time > routeSeconds - lastCallSeconds) faults.push(`${kind} at ${time} s comes too late in the route`);
    if (Math.abs(x) > 160) faults.push(`${kind} at ${time} s stands off the screen`);
    return faults;
  });
}
