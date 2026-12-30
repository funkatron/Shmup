// The ground enemies' values Edward can change (2026-12-30: "I need to be able to tweak ground units"): one group
// of sliders for each kind, shared by the ?tune panel and the enemy behavior tool. The hit points and rate of fire
// of all of them together are under Pacing (src/pacing.ts), and multiply what is set here.
import { groundKinds } from "./ground-kinds";
import { groundDrive, type GroundKind } from "./ground-script";
import { samMissile, samRules } from "./sam";
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const groundTuneIds = ["flak", "tank", "sam", "gunboat", "trainEngine", "trainGuns", "trainCannon"] as const;
export type GroundTuneId = (typeof groundTuneIds)[number];
export const groundTuneNames: Record<GroundTuneId, string> = {
  flak: "Flak turrets",
  tank: "Tanks",
  sam: "SAM vehicles",
  gunboat: "Gunboats",
  trainEngine: "Train engine",
  trainGuns: "Train gun cars",
  trainCannon: "Train cannon car",
};

/** The kind each group tunes. "guns" alone is what the enemy behavior tool has always called the roof guns. */
export const groundKindOf: Record<GroundTuneId, GroundKind> = {
  flak: "flak",
  tank: "tank",
  sam: "sam",
  gunboat: "gunboat",
  trainEngine: "engine",
  trainGuns: "guns",
  trainCannon: "cannon",
};

const gunKeys = [
  "turn",
  "firstShot",
  "interval",
  "charge",
  "shots",
  "fanSpread",
  "shotSpeed",
  "burst",
  "burstGap",
] as const;

const bodyParams = (id: GroundTuneId): SliderParam[] => [
  sliderParam(
    "hp",
    "Hit points (a cannon bolt deals 1, a missile 4)",
    "Body",
    groundKinds[groundKindOf[id]].hp,
    1,
    60,
    1,
  ),
];
const driveParam = (id: GroundTuneId, label: string) =>
  sliderParam("driving", label, "Flight", groundDrive[groundKindOf[id]], 0, 80, 1, "px/s");

function gunParams(id: GroundTuneId): SliderParam[] {
  const gun = groundKinds[groundKindOf[id]].gun!.rules;
  return [
    sliderParam("turn", "Gun's turn rate", "Attack", gun.turn, 20, 400, 5, "°/s"),
    sliderParam("firstShot", "First shot after", "Attack", gun.firstShot, 0.1, 5, 0.1, "s"),
    sliderParam("interval", "Time between volleys", "Attack", gun.interval, 0.4, 8, 0.1, "s"),
    sliderParam("charge", "Warning time (aim line shown)", "Attack", gun.charge, 0.1, 2, 0.05, "s"),
    sliderParam("shots", "Shots in a fan", "Attack", gun.shots, 1, 9, 1),
    sliderParam("fanSpread", "Fan spread, between the outermost shots", "Attack", gun.fanSpread, 0, 120, 2, "°"),
    sliderParam("shotSpeed", "Shot speed", "Attack", gun.shotSpeed, 60, 500, 10, "px/s"),
    sliderParam("burst", "Volleys one after another", "Attack", gun.burst, 1, 6, 1),
    sliderParam("burstGap", "Time between those volleys", "Attack", gun.burstGap, 0.05, 0.6, 0.05, "s"),
  ];
}

const samParams: SliderParam[] = [
  sliderParam("firstDrive", "Drives before its first stop for", "Flight", samRules.firstDrive, 0.5, 6, 0.1, "s"),
  sliderParam("drive", "Drives between stops for", "Flight", samRules.drive, 0.4, 6, 0.1, "s"),
  sliderParam("raise", "Warning time (rack going up)", "Attack", samRules.raise, 0.3, 3, 0.1, "s"),
  sliderParam("missiles", "Missiles in a salvo", "Attack", samRules.missiles, 1, 4, 1),
  sliderParam("gap", "Time between those missiles", "Attack", samRules.gap, 0.2, 2, 0.1, "s"),
  sliderParam("missileSpeed", "Missile speed", "Attack", samMissile.speed, 80, 400, 10, "px/s"),
  sliderParam("missileHp", "Missile's hit points", "Attack", samMissile.course.hp, 1, 10, 1),
  sliderParam(
    "missileTurn",
    "How sharply a missile turns toward you",
    "Attack",
    Math.round((samMissile.course.seek.turn * 180) / Math.PI),
    0,
    240,
    5,
    "°/s",
  ),
  sliderParam("missileSeek", "Seconds it goes on turning", "Attack", samMissile.course.seek.seconds, 0, 5, 0.1, "s"),
];

const onStreet = "Driving speed, on top of the street's own scroll";
export const groundTuneParams: Record<GroundTuneId, SliderParam[]> = {
  flak: [...bodyParams("flak"), ...gunParams("flak")],
  tank: [...bodyParams("tank"), driveParam("tank", onStreet), ...gunParams("tank")],
  sam: [...bodyParams("sam"), driveParam("sam", onStreet), ...samParams],
  gunboat: [...bodyParams("gunboat"), driveParam("gunboat", onStreet), ...gunParams("gunboat")],
  // The cars are coupled, so the engine's speed is the train's.
  trainEngine: [
    ...bodyParams("trainEngine"),
    driveParam("trainEngine", "The train's driving speed, on top of the street's own scroll"),
  ],
  trainGuns: [...bodyParams("trainGuns"), ...gunParams("trainGuns")],
  trainCannon: [...bodyParams("trainCannon"), ...gunParams("trainCannon")],
};

/** Makes the running game use these values for one kind. A unit already on the street keeps the hit points it has. */
export function applyGroundValues(id: GroundTuneId, values: SliderValues) {
  const kind = groundKinds[groundKindOf[id]];
  kind.hp = values.hp;
  if (kind.gun) for (const key of gunKeys) kind.gun.rules[key] = values[key];
  if (id === "trainEngine") groundDrive.engine = groundDrive.guns = groundDrive.cannon = values.driving;
  else if ("driving" in values) groundDrive[groundKindOf[id]] = values.driving;
  if (id !== "sam") return;
  const { firstDrive, drive, raise, missiles, gap } = values;
  Object.assign(samRules, { firstDrive, drive, raise, missiles, gap });
  samMissile.speed = values.missileSpeed;
  samMissile.course.hp = values.missileHp;
  samMissile.course.seek.turn = (values.missileTurn * Math.PI) / 180;
  samMissile.course.seek.seconds = values.missileSeek;
}
