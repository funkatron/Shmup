// The game's tuned values as of build 6c6275f (2026-12-29), for the tests of how things work. Edward tunes them
// often, and a test of a path, a timer or a formula should not fail because a number moved. The values the game
// ships are checked in src/shipped-values.test.ts. Only tests import this.
import { enemyWidths, defaultSpeeds } from "./encounters";
import { bastionRules } from "./bastion";
import { bombRules } from "./bomb";
import { cannonRules } from "./cannon-fire";
import { carrierRules } from "./carrier";
import { droneRules } from "./drone-fire";
import { fighterRules } from "./fighter-tuning";
import { frigateRules } from "./frigate";
import { missileRules } from "./missile-flight";
import { pacingRules } from "./pacing";
import { patrolRules } from "./patrol-warden";
import { raiderRules } from "./raider";
import { reaperRules } from "./reaper";
import { scoutRules } from "./scout";
import { soundLevels } from "./sound-levels";
import { stalkerRules } from "./stalker";
import { strikerRules } from "./striker";
import { superWardenRules } from "./super-warden";
import { survivalRules } from "./survival";

const pinned: readonly (readonly [object, object])[] = [
  [enemyWidths, { scout: 24, raider: 60, striker: 24, stalker: 56, carrier: 48, frigate: 86 }],
  [defaultSpeeds, { scout: 1, raider: 1, striker: 1.35, stalker: 1.35, carrier: 0.8, frigate: 0.8 }],
  [
    bastionRules,
    {
      hp: 4,
      guns: 2,
      turn: 150,
      firstShot: 1,
      stagger: 0.3,
      interval: 1.5,
      charge: 0.5,
      shots: 2,
      fanSpread: 9,
      shotSpeed: 200,
    },
  ],
  [
    bombRules,
    {
      start: 2,
      most: 3,
      everyDrops: 4,
      damage: 125,
      superWardenFactor: 1.2,
      halfWidth: 90,
      reachSeconds: 0.35,
      seconds: 0.8,
      glowSeconds: 1.4,
    },
  ],
  [
    cannonRules,
    {
      shotsPerSecond: 8,
      speed: 1500,
      damage: 1,
      fanDegrees: 5,
      twinGap: 9,
      noseOffset: 28,
      podSpread: 12,
      podDrop: 3,
      podMuzzle: 9,
      boltLength: 41,
    },
  ],
  [carrierRules, { hp: 1, rate: 76, height: 210 }],
  [
    droneRules,
    {
      volleySeconds: 0.5,
      lengthShare: 0.5,
      speedShare: 3.75,
      damage: 2,
      guardRadius: 89,
      guardVolleySeconds: 0.125,
      guardBeamScale: 0.2,
      guardTurnScale: 3,
      ramRadius: 32,
      ramSpeed: 1500,
    },
  ],
  [fighterRules, { shotRadius: 16, gearLow: 170, gearHigh: 280 }],
  [
    frigateRules,
    {
      hp: 16,
      duration: 12,
      transition: 1.2,
      sweep: 120,
      pace: 50,
      height: 145,
      firstSalvo: 1.2,
      interval: 2,
      ignition: 0.5,
      missiles: 3,
      spread: 45,
      missileSpeed: 220,
    },
  ],
  [
    missileRules,
    {
      cooldownSeconds: 1.5,
      volleyCounts: [1, 2, 4, 6],
      spreadDegrees: 140,
      railSpacing: 5,
      ignitionSeconds: 0.3,
      speed: 700,
      launchSpeedShare: 0.25,
      accelerationSeconds: 0.8,
      homingDelaySeconds: 0.1,
      turnDegreesPerSecond: 360,
      fireOnLock: true,
      straightenDelaySeconds: 0.25,
      straightenDegreesPerSecond: 240,
      lifetimeSeconds: 2.86,
      damage: 3,
      trailSeconds: 0.6,
      plumeLength: 12,
      ignitionBoost: 1,
      boostFadeSeconds: 0.5,
    },
  ],
  [pacingRules, { crowdLimit: 12, thinSky: 3, thinSeconds: 1, groundHp: 1, groundRate: 0.75 }],
  [
    patrolRules,
    {
      hp: 200,
      sweep: 108,
      bob: 80,
      height: 170,
      pace: 110,
      rage: 25,
      firstShot: 2,
      interval: 2.01,
      shots: 3,
      fanSpread: 20,
      shotSpeed: 250,
      fearRadius: 140,
      holdFireRadius: 200,
      fearEase: 0.4,
    },
  ],
  [
    raiderRules,
    {
      hp: 6,
      duration: 7,
      sweep: 60,
      pace: 1.8,
      top: 45,
      dive: 220,
      firstShot: 1,
      interval: 2,
      shots: 1,
      spread: 0,
      shotSpeed: 220,
    },
  ],
  [
    reaperRules,
    {
      hp: 50,
      sweep: 110,
      top: 75,
      dive: 110,
      pace: 0.9,
      closing: 85,
      rage: 25,
      firstShot: 1.3,
      interval: 1.2,
      shots: 3,
      fanSpread: 50,
      shotSpeed: 220,
      bladeEvery: 1,
      bladeAim: 1.5,
      bladeSweep: 0.35,
      bladeArc: 80,
      bladeLength: 145,
      bladeFold: 2,
    },
  ],
  [scoutRules, { rateLeft: 130, rateRight: 140, fanDelay: 4, fanShots: 0, fanSpread: 25, shotSpeed: 200, safe: 90 }],
  [soundLevels, { enemyFireShare: 1, fighterHitShare: 1, enemyHitShare: 1, explosionShare: 1, musicShare: 1 }],
  [
    stalkerRules,
    {
      hp: 12,
      count: 3,
      duration: 8,
      approach: 2,
      spread: 85,
      weave: 40,
      stack: 60,
      firstShot: 0.3,
      stagger: 0.5,
      interval: 3,
      shots: 3,
      fanSpread: 15,
      shotSpeed: 220,
    },
  ],
  [
    strikerRules,
    {
      hp: 2,
      count: 9,
      duration: 6,
      pace: 1.4,
      lane: 42,
      vee: 36,
      height: 125,
      weave: 30,
      weaveRate: 2.5,
      descent: 60,
      firstShot: 2,
      stagger: 0.16,
      interval: 2,
      shotSpeed: 140,
    },
  ],
  [
    superWardenRules,
    {
      hp: 1000,
      sway: 22,
      pace: 40,
      height: 140,
      stage2: 66.66666666666667,
      stage3: 50,
      firstShot: 3.5,
      warn: 1.3,
      interval: 1.6,
      shots: 6,
      fanSpread: 130,
      curtainWidth: 270,
      shotSpeed: 250,
      beamAim: 2,
      beamSweep: 3.5,
      beamArc: 40,
      beamWidth: 60,
      beamRest: 3,
      openDamage: 1.5,
    },
  ],
  [
    survivalRules,
    {
      lives: 3,
      maxLives: 5,
      safeSeconds: 2.5,
      shieldSeconds: 1,
      powerLoss: 1,
      reserveCap: 5,
      contactDamage: 12,
      contactCore: 0.6,
      extendAt: 30000,
      extendEvery: 50000,
      lifeBonus: 5000,
      surplusBonus: { first: 500, step: 500, most: 5000 },
      continues: Infinity,
      endSeconds: { cleared: 5.22, lost: 2.5 },
      shotSpeedShare: 1,
    },
  ],
];

/** Puts the pinned values in place for the whole test file: call it before anything that reads them. */
export function pinRules() {
  for (const [rules, values] of pinned) Object.assign(rules, values);
}
