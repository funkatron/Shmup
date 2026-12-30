// The Reaper: drifts in its lane and attacks: every `bladeEvery`th attack (by default every one, so
// it fires no fans) it closes in, aims and sweeps a blade, then folds it away; other attacks are
// fans. One arrives in the valley and twins arrive near the end of the route (`reaperArrivals` in
// src/encounters.ts). Shared by the game (src/main.ts) and the enemy behavior tool
// (tools/enemy-behavior). Values are the game's as of build 7d3dafa, with Edward's Tune runs on
// builds 3054a3a and 7d3dafa as the new defaults (agents/log.md, 2026-12-17 and 2026-12-18).
import { sliderParam, type SliderParam, type SliderValues } from "./slider-param";
import type { ReaperLane } from "./encounters";

export const reaperRules = {
  /** Hit points. */
  hp: 100,
  /** How far the lone Reaper drifts to either side of the centre line; twins drift half as far, and never past `twinReach`. */
  sweep: 160,
  /** The highest point of its drift, from the top of the playfield. */
  top: 40,
  /** How far down the screen its drift reaches below the top. */
  dive: 110,
  /** How fast it drifts. */
  pace: 2.43,
  /** How quickly it closes on its target, drifting or striking, as a percentage of its first design. */
  closing: 150,
  /** Percent faster it drifts and attacks when nearly destroyed. */
  rage: 25,
  /** Seconds it takes to slide in cloaked, up to its first attack; 0 to drop in in full view (Edward, 2026-12-28). */
  cloak: 4,
  /** Seconds its cloak takes to fall, just before that attack. */
  reveal: 0.5,
  /** How plain the cloak's shimmer is, as a percentage of its first design. */
  shimmer: 100,
  /** Seconds after arrival before its first attack, when it is not cloaked; the right twin waits `reaperTwinStagger` longer. */
  firstShot: 4,
  /** Seconds between fans. */
  interval: 3,
  /** Shots in a fan. */
  shots: 1,
  /** Degrees between the outermost shots of a fan. */
  fanSpread: 50,
  /** Shot speed in pixels per second. */
  shotSpeed: 120,
  /** The blade comes out on every nth attack; 0 for never. */
  bladeEvery: 1,
  /** Seconds it aims the blade, showing its reach, before sweeping. */
  bladeAim: 1.25,
  /** Seconds a sweep takes. */
  bladeSweep: 0.45,
  /** Degrees the blade sweeps across. */
  bladeArc: 30,
  /** The blade's length in pixels. */
  bladeLength: 145,
  /** Seconds it takes to fold the blade away before drifting again. */
  bladeFold: 3.55,
};
export type ReaperRules = typeof reaperRules;

/** One Reaper's flight and attack state. `attack` is 0 drifting, 1 aiming, 2 sweeping, 3 folding. */
export type ReaperState = {
  age: number;
  phase: number;
  cooldown: number;
  attack: number;
  attackAge: number;
  volley: number;
  aim: number;
  /** Seconds since its cloak began to fall; undefined while it is cloaked. */
  unveiled?: number;
};

/** Seconds an uncloaked Reaper takes to drop in from above; it holds its first attack until then. */
export const reaperEntrySeconds = 1.5;
/** How far above its drift a Reaper starts its drop. */
const entryDrop = 190;
/** The same for a cloaked one, which slides in slowly and is on the screen for most of it. */
const cloakedDrop = 130;
/**
 * Extra seconds the right twin waits before its first attack: half of one blade's cycle, so the
 * twins take turns (Edward, 2026-12-28). `waits` in `stepReaper` keeps them apart after that.
 */
export const reaperTwinStagger = 2.2;
/** Seconds after folding its blade before its next fan. */
const bladeRecovery = 0.5;
/** Fan shots leave from below the hull. */
export const reaperMuzzleDrop = 24;
/** While striking it hovers this share of a blade's length above the fighter, within these heights. */
const strikeHeightShare = 0.78;
const strikeTop = 40;
const strikeBottom = 340;
/** How quickly it closes on its target each second at 100% `closing`: drifting, aiming, and vertically. */
const driftCatchUp = 5;
const aimCatchUp = 3;
const verticalCatchUp = 4;
/** At this share of its hit points or below, its hull shows cracks. */
export const reaperCrackedShare = 16 / 50;
/** Drift sway and bob rates against its phase. */
const swayRate = 1.1;
const bobRate = 0.9;

/** The farthest a twin drifts from its centre: with their centres 180 px apart, 80 px hulls would touch past it. */
const twinReach = 50;

// Drift centre and swing for each lane, and the band it keeps to when it closes in to strike.
export const reaperLanes: Record<ReaperLane, { center: number; swingShare: number; min: number; max: number }> = {
  [-1]: { center: 90, swingShare: 0.5, min: 40, max: 140 },
  0: { center: 180, swingShare: 1, min: 40, max: 320 },
  1: { center: 270, swingShare: 0.5, min: 220, max: 320 },
};

/** Where a Reaper drifts at `phase`. Twins mirror each other. */
export function reaperDrift(lane: ReaperLane, phase: number, rules: ReaperRules = reaperRules) {
  const { center, swingShare } = reaperLanes[lane];
  const mirror = lane === 1 ? -1 : 1;
  const reach = lane === 0 ? rules.sweep : Math.min(twinReach, rules.sweep * swingShare);
  return {
    x: center + mirror * reach * Math.sin(phase * swayRate),
    y: rules.top + rules.dive * (0.5 - 0.5 * Math.cos(phase * bobRate)),
  };
}

/** The x a Reaper closes to while it strikes: over the ship, but within its lane. */
export function reaperAttackX(lane: ReaperLane, shipX: number) {
  const { min, max } = reaperLanes[lane];
  return Math.min(max, Math.max(min, shipX));
}

/** Seconds a Reaper takes to come in from above. */
const reaperEntry = (rules: ReaperRules) => (rules.cloak > 0 ? rules.cloak : reaperEntrySeconds);

/** A cloaked Reaper drifts at this share of its pace. */
const cloakedPace = 0.5;
/** Below this share of its hit points its cloak falls early, so gunfire never destroys one unseen. A bomb still can. */
export const reaperUnveilShare = 0.8;

/** How much of a Reaper shows: 0 cloaked, 1 in full view. */
export const reaperShown = (state: ReaperState, rules: ReaperRules = reaperRules) =>
  rules.cloak <= 0 ? 1 : state.unveiled === undefined ? 0 : Math.min(1, state.unveiled / rules.reveal);

/** How far above its drift a Reaper still is `age` seconds after arriving. */
export const reaperEntryOffset = (age: number, rules: ReaperRules = reaperRules) =>
  (rules.cloak > 0 ? cloakedDrop : entryDrop) * (1 - Math.min(1, age / reaperEntry(rules)));

/** Seconds before a newly arrived Reaper's first attack. */
export const reaperFirstCooldown = (lane: ReaperLane, rules: ReaperRules = reaperRules) =>
  rules.firstShot + (lane === 1 ? reaperTwinStagger : 0);

/** How much faster a Reaper drifts and attacks with `hpShare` of its hit points left. */
export const reaperBoost = (hpShare: number, rules: ReaperRules = reaperRules) =>
  1 + (1 - hpShare) * (rules.rage / 100);

/** The heading of each shot of a fan aimed along `aim` radians. */
export function reaperFanAngles(aim: number, rules: ReaperRules = reaperRules) {
  const spread = (rules.fanSpread * Math.PI) / 180;
  return Array.from({ length: rules.shots }, (_, i) =>
    rules.shots > 1 ? aim + (i / (rules.shots - 1) - 0.5) * spread : aim,
  );
}

/** The edges of the cone the blade will sweep, while the Reaper aims along `aim`. */
export const reaperBladeCone = (aim: number, rules: ReaperRules = reaperRules) =>
  [aim - (rules.bladeArc * Math.PI) / 360, aim + (rules.bladeArc * Math.PI) / 360] as const;

/** The blade's heading `attackAge` seconds into its sweep. */
export const reaperBladeAngle = (aim: number, attackAge: number, rules: ReaperRules = reaperRules) =>
  aim + ((Math.min(1, attackAge / rules.bladeSweep) - 0.5) * rules.bladeArc * Math.PI) / 180;

/** How far the blade is unfolded, from 0 stowed to 1 out, for drawing the hull. */
export function reaperBladeDeploy(state: ReaperState, rules: ReaperRules = reaperRules) {
  if (state.attack === 1) return Math.min(1, state.attackAge / rules.bladeAim);
  if (state.attack === 2) return 1;
  if (state.attack === 3) return Math.max(0, 1 - state.attackAge / rules.bladeFold);
  return 0;
}

/** Whether a Reaper is aiming or sweeping its blade. Its twin starts no attack meanwhile. */
export const reaperStriking = (state: ReaperState) => state.attack === 1 || state.attack === 2;

/** What a Reaper did in one step, for the caller to draw, sound and test against the fighter. */
export type ReaperStep = {
  /** Set on the step its cloak begins to fall. */
  unveils?: boolean;
  /** Headings of a fan fired from below the hull this step. */
  fan?: number[];
  /** Set on the step it starts aiming a new blade attack. */
  bladeStarted?: boolean;
  /** Set while aiming: the heading the blade's cone is centred on. */
  aiming?: number;
  /** Set while sweeping: the blade's heading this step. */
  sweeping?: number;
};

/**
 * Advances a Reaper by `seconds`: drifts or closes in on the fighter, then fires, aims, sweeps
 * or folds. `body` is its position, moved in place. Fans and blades are returned, not fired.
 * While it `waits` it starts no attack, but finishes one already begun.
 */
export function stepReaper(
  state: ReaperState,
  body: { x: number; y: number },
  seconds: number,
  lane: ReaperLane,
  hpShare: number,
  ship: { x: number; y: number },
  rules: ReaperRules = reaperRules,
  waits = false,
): ReaperStep {
  const boost = reaperBoost(hpShare, rules);
  state.age += seconds;
  const cloaked = rules.cloak > 0 && state.unveiled === undefined;
  state.phase += seconds * rules.pace * boost * (cloaked ? cloakedPace : 1);
  const entry = reaperEntryOffset(state.age, rules);
  let { x: tx, y: ty } = reaperDrift(lane, state.phase, rules);
  if (reaperStriking(state)) {
    tx = reaperAttackX(lane, ship.x);
    ty = Math.min(strikeBottom, Math.max(strikeTop, ship.y - rules.bladeLength * strikeHeightShare));
  }
  const closing = seconds * (rules.closing / 100);
  body.x += (tx - body.x) * Math.min(1, closing * (state.attack === 1 ? aimCatchUp : driftCatchUp));
  body.y += (ty - entry - body.y) * Math.min(1, closing * verticalCatchUp);
  const step: ReaperStep = {};
  if (state.unveiled !== undefined) state.unveiled += seconds;
  if (state.attack === 0) {
    // A cloaked Reaper's wait is timed to run out as it finishes sliding in.
    if (!cloaked || state.age >= rules.cloak - rules.firstShot) state.cooldown -= seconds * boost;
    if (cloaked && ((state.cooldown <= rules.reveal && !waits) || hpShare < reaperUnveilShare)) {
      state.unveiled = 0;
      step.unveils = true;
    }
    const ready = rules.cloak > 0 ? reaperShown(state, rules) >= 1 : state.age >= reaperEntrySeconds;
    if (state.cooldown <= 0 && ready && !waits) {
      const aim = Math.atan2(ship.y - body.y, ship.x - body.x);
      if (rules.bladeEvery > 0 && state.volley++ % rules.bladeEvery === rules.bladeEvery - 1) {
        state.attack = 1;
        state.attackAge = 0;
        state.aim = aim;
        step.bladeStarted = true;
      } else {
        step.fan = reaperFanAngles(aim, rules);
        state.cooldown = rules.interval;
      }
    }
    return step;
  }
  state.attackAge += seconds;
  if (state.attack === 1) {
    state.aim = Math.atan2(ship.y - body.y, ship.x - body.x);
    step.aiming = state.aim;
    if (state.attackAge >= rules.bladeAim) {
      state.attack = 2;
      state.attackAge = 0;
    }
  } else if (state.attack === 2) {
    step.sweeping = reaperBladeAngle(state.aim, state.attackAge, rules);
    if (state.attackAge >= rules.bladeSweep) {
      state.attack = 3;
      state.attackAge = 0;
    }
  } else if (state.attackAge >= rules.bladeFold) {
    state.attack = 0;
    state.cooldown = bladeRecovery;
  }
  return step;
}

/** The Reaper sliders shown by the enemy behavior tool and the ?tune panel. */
export const reaperParams: SliderParam[] = [
  sliderParam("hp", "Hit points (a cannon bolt deals 1, a missile 4)", "Body", reaperRules.hp, 10, 200, 5),
  sliderParam(
    "sweep",
    "Side-to-side reach, either side of its centre line (twins reach half as far, 50 px at most)",
    "Flight",
    reaperRules.sweep,
    0,
    160,
    5,
    "px",
  ),
  sliderParam(
    "top",
    "Highest point of its drift, below the top of the screen",
    "Flight",
    reaperRules.top,
    40,
    240,
    5,
    "px",
  ),
  sliderParam("dive", "Dive depth, below its highest point", "Flight", reaperRules.dive, 0, 240, 5, "px"),
  sliderParam("pace", "Drift pace", "Flight", reaperRules.pace, 0.2, 3, 0.01),
  sliderParam("closing", "How quickly it closes on its target", "Flight", reaperRules.closing, 20, 200, 5, "%"),
  sliderParam("rage", "Extra speed when nearly destroyed", "Flight", reaperRules.rage, 0, 200, 5, "%"),
  sliderParam(
    "cloak",
    "Slides in cloaked for (0 to drop in in full view)",
    "Cloak",
    reaperRules.cloak,
    0,
    8,
    0.25,
    "s",
  ),
  sliderParam("reveal", "Time its cloak takes to fall", "Cloak", reaperRules.reveal, 0.1, 2, 0.05, "s"),
  sliderParam("shimmer", "How plain the shimmer is", "Cloak", reaperRules.shimmer, 0, 300, 10, "%"),
  sliderParam("firstShot", "First attack after (when not cloaked)", "Attack", reaperRules.firstShot, 0.3, 5, 0.1, "s"),
  sliderParam("interval", "Time between fans", "Attack", reaperRules.interval, 0.3, 5, 0.1, "s"),
  sliderParam("shots", "Shots in a fan", "Attack", reaperRules.shots, 1, 13, 1),
  sliderParam("fanSpread", "Fan spread, between the outermost shots", "Attack", reaperRules.fanSpread, 0, 180, 5, "°"),
  sliderParam("shotSpeed", "Shot speed", "Attack", reaperRules.shotSpeed, 60, 500, 10, "px/s"),
  sliderParam("bladeEvery", "Blade on every nth attack (0 for never)", "Attack", reaperRules.bladeEvery, 0, 6, 1),
  sliderParam("bladeAim", "Blade warning time", "Attack", reaperRules.bladeAim, 0.1, 2.5, 0.05, "s"),
  sliderParam("bladeSweep", "Blade sweep time", "Attack", reaperRules.bladeSweep, 0.1, 2, 0.05, "s"),
  sliderParam(
    "bladeArc",
    "Blade sweep arc, centred on where it aimed",
    "Attack",
    reaperRules.bladeArc,
    10,
    180,
    5,
    "°",
  ),
  sliderParam("bladeLength", "Blade length", "Attack", reaperRules.bladeLength, 40, 260, 5, "px"),
  sliderParam("bladeFold", "Rest after the blade", "Attack", reaperRules.bladeFold, 0.2, 4, 0.05, "s"),
];

/** Reaper rules from slider values; the slider keys are the rule names. */
export const reaperRulesFrom = (values: SliderValues): ReaperRules => ({ ...reaperRules, ...values });
