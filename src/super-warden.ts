// The Super Warden: the boss. It sways above the fighter and attacks with fans at first, then fans
// and curtains, then fans, curtains and a sweeping beam, faster as it takes damage. Shared by the
// game (src/main.ts) and the enemy behavior tool (tools/enemy-behavior). Values are the game's as
// of build 7d3dafa, with Edward's Tune runs on builds 3054a3a and 7d3dafa as the new defaults
// (agents/log.md, 2026-12-17 and 2026-12-18).
import { podMouth, podSize, superWardenTurrets, turretRules } from "./super-warden-art";
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const superWardenRules = {
  /** Hit points. Approved durability (agents/gameplay-specification.md). */
  hp: 2000,
  /** How far it sways to each side of the middle, in pixels. */
  sway: 22,
  /** How fast it sways. */
  pace: 60,
  /** Its height on screen once it has dropped in, in pixels from the top. Its engines pass behind the score and its meter: raised from 140 in his Tune run (Edward, 2026-12-29). */
  height: 110,
  /** Curtains join the fans once its health falls to this percentage or below. */
  stage2: 200 / 3,
  /** The beam joins them once its health falls to this percentage or below. */
  stage3: 50,
  /** Seconds after it appears before its first attack. */
  firstShot: 3.5,
  /** Seconds its warning lines show before each fan or curtain. */
  warn: 1.3,
  /** Seconds between attacks at full health; at no health left they come twice as often, but never under a second apart. */
  interval: 1.6,
  /** Shots in a fan or curtain. */
  shots: 8,
  /** Degrees between the outermost shots of a fan. */
  fanSpread: 130,
  /** Pixels between the outermost shots of a curtain. */
  curtainWidth: 270,
  /** Shot speed in pixels per second. */
  shotSpeed: 250,
  /** Seconds the beam's warning band follows the fighter before it fires. */
  beamAim: 1.5,
  /** Seconds the beam sweeps. */
  beamSweep: 4,
  /** Degrees the beam sweeps through, centred on where it last aimed. */
  beamArc: 50,
  /** Beam width in pixels. */
  beamWidth: 60,
  /** Seconds it rests after the beam before warning of its next attack. */
  beamRest: 3,
  /** Its damage is multiplied by this while its nose is open: "Open means weak" (Edward, 2026-12-28). */
  openDamage: 1.5,
};
export type SuperWardenRules = typeof superWardenRules;

export type SuperWardenAttack = "fan" | "barrage" | "beam";
/** The boss's clock, sway, next attack time, current attack, aim and how many attacks it has made. */
export type SuperWardenState = {
  age: number;
  phase: number;
  next: number;
  attack: SuperWardenAttack;
  warned: boolean;
  /** The age its beam started, or -1 when there is none. */
  beamStarted: number;
  aim: number;
  /** How far off the fighter was when it last aimed a fan or curtain. */
  range: number;
  salvo: number;
  /** Fans fired so far, which sets the side the next one is turned to. */
  fans: number;
};

/** Seconds it takes to drop in from above, and from how far. */
export const superWardenEntrySeconds = 1.8;
const entryDrop = 200;
/** Attacks never come closer together than this, however hurt it is. */
const shortestInterval = 1;
/** The beam widens from a sliver and narrows again over 1/25 of its sweep at each end. */
const beamFadeRate = 25;
const beamSliver = 0.08;
/** Its fans and curtains are aimed from this share of the drawn hull's width below its middle: the nose. */
export const superWardenMuzzleShare = 0.266;

/** A Super Warden that has just appeared. */
export const newSuperWardenState = (rules: SuperWardenRules = superWardenRules): SuperWardenState => ({
  age: 0,
  phase: 0,
  next: rules.firstShot,
  attack: "fan",
  warned: false,
  beamStarted: -1,
  aim: 0,
  range: 0,
  salvo: 0,
  fans: 0,
});

/** The share of its hit points left, from 0. */
export const superWardenHealth = (hp: number, rules: SuperWardenRules = superWardenRules) => Math.max(0, hp / rules.hp);

/** Its stage at `health`: 0 fans only, 1 fans and curtains, 2 fans, curtains and the beam. */
export const superWardenStage = (health: number, rules: SuperWardenRules = superWardenRules) =>
  health > rules.stage2 / 100 ? 0 : health > rules.stage3 / 100 ? 1 : 2;

/** Its attack at `stage` after `salvo` attacks. */
export function superWardenAttack(stage: number, salvo: number): SuperWardenAttack {
  if (stage === 0) return "fan";
  if (stage === 1) return salvo % 2 ? "barrage" : "fan";
  return (["fan", "barrage", "beam"] as const)[salvo % 3];
}

/** Where it is at `phase` along its sway, `age` seconds after it appeared. */
export function superWardenPosition(phase: number, age: number, rules: SuperWardenRules = superWardenRules) {
  return {
    x: 180 + rules.sway * Math.sin(phase / 100),
    y: rules.height - entryDrop * (1 - Math.min(1, age / superWardenEntrySeconds)),
  };
}

/** One shot of a fan or curtain: where it starts across the screen and its heading. */
export type SuperWardenShot = { x: number; angle: number };

/**
 * How far fan number `fans` is turned, in radians. An even fan leaves its middle gap on the fighter, so a
 * pilot who stayed still was never hit; turned by half a gap, one of its shots flies straight at the
 * fighter. The side changes with each fan.
 */
export function superWardenFanTurn(fans: number, rules = superWardenRules) {
  if (rules.shots % 2) return 0;
  const gap = (rules.fanSpread * Math.PI) / 180 / (rules.shots - 1);
  return ((fans % 2 ? -1 : 1) * gap) / 2;
}

/** The shots of `attack` from a muzzle at `x`: fan number `fans` about `aim` radians, or a curtain straight down. */
export function superWardenVolley(
  attack: SuperWardenAttack,
  x: number,
  aim: number,
  rules = superWardenRules,
  fans = 0,
) {
  const turn = superWardenFanTurn(fans, rules);
  return Array.from({ length: rules.shots }, (_, i): SuperWardenShot => {
    const k = rules.shots > 1 ? i / (rules.shots - 1) - 0.5 : 0;
    return attack === "barrage"
      ? { x: x + k * rules.curtainWidth, angle: Math.PI / 2 }
      : { x, angle: aim + turn + (k * rules.fanSpread * Math.PI) / 180 };
  });
}

/** The nose doors take this long to open and to close, and stay open this long after the beam. */
const noseRules = { swingSeconds: 0.7, lingerSeconds: 0.9 };

/**
 * How far the nose is open, from 0 to 1. It opens as the beam starts to aim, which is the beam's warning,
 * stays open while it fires, and closes a moment after.
 */
export function superWardenNose(state: SuperWardenState, rules: SuperWardenRules = superWardenRules) {
  if (state.beamStarted < 0) return 0;
  const age = state.age - state.beamStarted;
  const closing = age - rules.beamAim - rules.beamSweep - noseRules.lingerSeconds;
  const open = Math.min(age / noseRules.swingSeconds, 1 - closing / noseRules.swingSeconds);
  return Math.max(0, Math.min(1, open));
}

/** Whether the nose is open far enough to be weak. */
export const superWardenOpen = (state: SuperWardenState, rules: SuperWardenRules = superWardenRules) =>
  superWardenNose(state, rules) >= 0.5;

/** One shot as a turret fires it: which turret, where it leaves the barrels, and its heading. */
export type TurretShot = { turret: number; x: number; y: number; angle: number };
/** A fighter nearer than this is aimed at as if it were this far off, so the turrets do not cross their fire on it. */
const nearestRange = 60;

/**
 * Hands a fan to the turrets of a hull centred on `hull`, at `scale` of its shipped width. The shots are aimed
 * so that, at the range the fighter was at, they arrive where the fan's own would have: the same gaps to fly
 * through, and the same shot straight at the fighter.
 */
export function turretShots(
  volley: readonly SuperWardenShot[],
  muzzle: { x: number; y: number },
  range: number,
  hull: { x: number; y: number },
  scale = 1,
): TurretShot[] {
  const last = superWardenTurrets.length - 1;
  const reach = Math.max(nearestRange, range);
  return volley.map((shot, index) => {
    // A fan is listed from the right of the screen to the left.
    const across = volley.length > 1 ? index / (volley.length - 1) : 0.5;
    const turret = Math.round((1 - across) * last);
    const mount = superWardenTurrets[turret];
    const at = { x: hull.x + mount.x * scale, y: hull.y + mount.y * scale };
    const barrel = turretRules.barrel * scale;
    const target = { x: muzzle.x + reach * Math.cos(shot.angle), y: muzzle.y + reach * Math.sin(shot.angle) };
    const angle = Math.atan2(target.y - at.y, target.x - at.x);
    return { turret, x: at.x + barrel * Math.cos(angle), y: at.y + barrel * Math.sin(angle), angle };
  });
}

/** A curtain's warning lines start this far below the hull's centre, clear of its turrets. */
export const curtainGuideDrop = 36;

/** One missile of a curtain: the lane it falls down, and the mouth of the pod's tube it leaves. */
export type PodLaunch = { x: number; mouth: { x: number; y: number } };

/** Hands a curtain, listed from the left, to the pods of a hull centred on `hull`: the left half to the left one. */
export function podLaunches(
  volley: readonly SuperWardenShot[],
  hull: { x: number; y: number },
  scale = 1,
): PodLaunch[] {
  const half = Math.ceil(volley.length / 2);
  return volley.map(({ x }, index) => {
    const pod = index < half ? 0 : 1;
    const place = pod ? index - half : index;
    const inPod = pod ? volley.length - half : half;
    const tube = Math.floor((place * podSize.tubes) / inPod);
    const mouth = podMouth(pod, tube);
    return { x, mouth: { x: hull.x + mouth.x * scale, y: hull.y + mouth.y * scale } };
  });
}

/** Where its fans are aimed from, and how far above that its core (the beam's source) sits. */
export type SuperWardenGeometry = { muzzleDrop: number; coreRise: number };

/** Its beam this step: still aiming (the warning band), or sweeping with its current width. */
export type SuperWardenBeam = {
  core: { x: number; y: number };
  angle: number;
  /** Seconds since the beam started. */
  age: number;
  /** The beam's width while it sweeps; absent while it is still aiming. */
  width?: number;
};

/** What the boss did in one step. */
export type SuperWardenStep = {
  x: number;
  y: number;
  muzzle: { x: number; y: number };
  stage: number;
  /** It began charging an attack this step (the charge sound). */
  charge?: boolean;
  /** Its beam started this step. */
  beamStarted?: boolean;
  beam?: SuperWardenBeam;
  /** The fan or curtain it is warning of; it fires this step when `fire` is set. */
  volley?: SuperWardenShot[];
  fire?: boolean;
};

/**
 * Advances the boss by `seconds` with `health` (0 to 1) of its hit points left: sways, warns of and
 * fires its fans and curtains, or aims and sweeps its beam.
 */
export function stepSuperWarden(
  state: SuperWardenState,
  seconds: number,
  health: number,
  ship: { x: number; y: number },
  geometry: SuperWardenGeometry,
  rules: SuperWardenRules = superWardenRules,
): SuperWardenStep {
  state.age += seconds;
  const boost = 2 - health;
  const stage = superWardenStage(health, rules);
  state.phase += seconds * rules.pace * boost;
  const { x, y } = superWardenPosition(state.phase, state.age, rules);
  const muzzle = { x, y: y + geometry.muzzleDrop };
  const step: SuperWardenStep = { x, y, muzzle, stage };
  if (state.beamStarted >= 0) {
    const age = state.age - state.beamStarted;
    const core = { x, y: muzzle.y - geometry.coreRise };
    if (age < rules.beamAim) {
      state.aim = Math.atan2(ship.y - core.y, ship.x - core.x);
      step.beam = { core, angle: state.aim, age };
    } else if (age < rules.beamAim + rules.beamSweep) {
      const p = (age - rules.beamAim) / rules.beamSweep;
      const angle = state.aim + ((p - 0.5) * Math.PI) / (180 / rules.beamArc);
      const fade = Math.max(beamSliver, Math.min(1, p * beamFadeRate, (1 - p) * beamFadeRate));
      step.beam = { core, angle, age, width: rules.beamWidth * fade };
    } else if (age >= rules.beamAim + rules.beamSweep + rules.beamRest) {
      state.beamStarted = -1;
      state.next = state.age + rules.warn;
    }
    return step;
  }
  if (state.age < state.next - rules.warn) return step;
  if (!state.warned) {
    state.attack = superWardenAttack(stage, state.salvo);
    state.aim = Math.atan2(ship.y - muzzle.y, ship.x - muzzle.x);
    state.range = Math.hypot(ship.x - muzzle.x, ship.y - muzzle.y);
    state.warned = true;
    step.charge = true;
    if (state.attack === "beam") {
      state.beamStarted = state.age;
      state.warned = false;
      state.salvo++;
      step.beamStarted = true;
      return step;
    }
  }
  step.volley = superWardenVolley(state.attack, muzzle.x, state.aim, rules, state.fans);
  if (state.age >= state.next) {
    step.fire = true;
    if (state.attack === "fan") state.fans++;
    state.salvo++;
    state.next = state.age + Math.max(shortestInterval, 1 / ((1 / rules.interval) * boost));
    state.warned = false;
  }
  return step;
}

/** The Super Warden sliders shown by the enemy behavior tool and the ?tune panel. */
export const superWardenParams: SliderParam[] = [
  sliderParam("hp", "Hit points", "Body", superWardenRules.hp, 100, 2000, 50),
  sliderParam(
    "sway",
    "Side-to-side sway, either side of the screen's centre",
    "Flight",
    superWardenRules.sway,
    0,
    80,
    2,
    "px",
  ),
  sliderParam("pace", "Sway pace", "Flight", superWardenRules.pace, 10, 160, 5),
  sliderParam("height", "Height, below the top of the screen", "Flight", superWardenRules.height, 60, 200, 5, "px"),
  sliderParam("stage2", "Curtains begin below health", "Attack", superWardenRules.stage2, 5, 100, 1, "%"),
  sliderParam("stage3", "Beam begins below health", "Attack", superWardenRules.stage3, 0, 95, 1, "%"),
  sliderParam("firstShot", "First attack after", "Attack", superWardenRules.firstShot, 1, 8, 0.1, "s"),
  sliderParam("warn", "Warning lines before each attack", "Attack", superWardenRules.warn, 0.2, 3, 0.1, "s"),
  sliderParam("interval", "Time between attacks at full health", "Attack", superWardenRules.interval, 1, 5, 0.01, "s"),
  sliderParam("shots", "Shots in a fan or curtain", "Attack", superWardenRules.shots, 2, 20, 1),
  sliderParam(
    "fanSpread",
    "Fan spread, between the outermost shots",
    "Attack",
    superWardenRules.fanSpread,
    20,
    180,
    5,
    "°",
  ),
  sliderParam(
    "curtainWidth",
    "Curtain width, between the outermost shots",
    "Attack",
    superWardenRules.curtainWidth,
    60,
    340,
    10,
    "px",
  ),
  sliderParam("shotSpeed", "Shot speed", "Attack", superWardenRules.shotSpeed, 60, 500, 10, "px/s"),
  sliderParam("beamAim", "Beam warning time", "Attack", superWardenRules.beamAim, 0.3, 5, 0.1, "s"),
  sliderParam("beamSweep", "Beam sweep time", "Attack", superWardenRules.beamSweep, 0.5, 8, 0.1, "s"),
  sliderParam(
    "beamArc",
    "Beam sweep arc, centred on where it aimed",
    "Attack",
    superWardenRules.beamArc,
    0,
    120,
    5,
    "°",
  ),
  sliderParam("beamWidth", "Beam width", "Attack", superWardenRules.beamWidth, 20, 160, 5, "px"),
  sliderParam("beamRest", "Rest after the beam", "Attack", superWardenRules.beamRest, 0, 8, 0.5, "s"),
  sliderParam("openDamage", "Damage taken while the nose is open", "Body", superWardenRules.openDamage, 1, 3, 0.1, "×"),
];

/** Super Warden rules from slider values; the slider keys are the rule names. */
export const superWardenRulesFrom = (values: SliderValues): SuperWardenRules => ({ ...superWardenRules, ...values });
