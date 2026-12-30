// The values the game ships, from Edward's Tune runs. The other tests run on pinned values (src/test-rules.ts), so
// a new Tune run changes this file and little else.
import { describe, expect, it } from "vitest";
import { bastionRules } from "./bastion";
import { bombDamage, bombRules } from "./bomb";
import { cannonRules } from "./cannon-fire";
import { carrierRules } from "./carrier";
import { droneRules } from "./drone-fire";
import { defaultSpeeds, enemyWidths } from "./encounters";
import { applyEnemyValues, defaultEnemyValues } from "./enemy-tuning";
import { frigateRules } from "./frigate";
import { missileRules, missileVolley, wingRails } from "./missile-flight";
import { applyPacingValues, defaultPacingValues, pacingRules } from "./pacing";
import { patrolRules } from "./patrol-warden";
import { raiderRules } from "./raider";
import { reaperRules } from "./reaper";
import { scoutRules } from "./scout";
import { applySoundValues, defaultSoundValues, soundLevels } from "./sound-levels";
import { stalkerRules } from "./stalker";
import { strikerRules } from "./striker";
import { superWardenRules } from "./super-warden";
import { applySurvivalValues, defaultSurvivalValues, survivalRules } from "./survival";
import { defaultTuning, tuningSummary } from "./tuning";

const enemies = {
  scoutRules,
  raiderRules,
  carrierRules,
  frigateRules,
  strikerRules,
  stalkerRules,
  reaperRules,
  bastionRules,
  patrolRules,
  superWardenRules,
};

describe("the shipped values", () => {
  it("are what every slider stands at, so Reset and play agree", () => {
    const before = structuredClone({ enemies, pacingRules, soundLevels, bombRules, survivalRules });
    applyEnemyValues(defaultEnemyValues());
    applyPacingValues(defaultPacingValues());
    applySoundValues(defaultSoundValues());
    applySurvivalValues(defaultSurvivalValues());
    expect({ enemies, pacingRules, soundLevels, bombRules, survivalRules }).toEqual(before);
    expect(tuningSummary(defaultTuning, "abc1234")).toContain("Changed: none");
  });

  // Edward's Tune run on build 6c6275f, 2026-12-30: "apply these settings as the default."
  it("are Edward's for the enemies", () => {
    expect(enemyWidths).toEqual({ scout: 24, raider: 60, striker: 26, stalker: 62, carrier: 72, frigate: 60 });
    expect(defaultSpeeds).toEqual({ scout: 1.3, raider: 1, striker: 1.35, stalker: 1.5, carrier: 0.75, frigate: 1 });
    expect(scoutRules).toMatchObject({ rateLeft: 160, rateRight: 170, fanShots: 0, safe: 150 });
    expect(raiderRules).toMatchObject({ hp: 10, top: 30, dive: 150, firstShot: 3, interval: 4, shotSpeed: 150 });
    expect(carrierRules).toMatchObject({ height: 140 });
    expect(frigateRules).toMatchObject({ hp: 12, sweep: 70, height: 90, firstSalvo: 5, interval: 6, missiles: 1 });
    expect(strikerRules).toMatchObject({ count: 7, duration: 10, lane: 40, vee: 22, height: 80, weave: 15 });
    expect(strikerRules).toMatchObject({ firstShot: 5, stagger: 0.34, interval: 5, shotSpeed: 110 });
    expect(stalkerRules).toMatchObject({ hp: 16, spread: 60, stack: 50, firstShot: 2, shots: 1, shotSpeed: 130 });
    expect(reaperRules).toMatchObject({ hp: 100, sweep: 100, top: 50, dive: 200, pace: 2, closing: 150 });
    expect(reaperRules).toMatchObject({
      bladeEvery: 2,
      bladeAim: 2.5,
      bladeSweep: 0.2,
      bladeArc: 35,
      bladeLength: 100,
    });
    expect(bastionRules).toMatchObject({
      turn: 90,
      firstShot: 2,
      interval: 3.1,
      charge: 1,
      fanSpread: 0,
      shotSpeed: 120,
    });
    expect(patrolRules).toMatchObject({ hp: 300, height: 105, pace: 170, shots: 2, fanSpread: 60, shotSpeed: 220 });
    expect(superWardenRules).toMatchObject({
      hp: 2000,
      sway: 36,
      pace: 50,
      shots: 10,
      curtainWidth: 220,
      beamSweep: 3,
    });
  });

  it("are Edward's for the fighter", () => {
    expect(defaultTuning.loadout).toEqual({ cannon: 1, missiles: 1, drones: 1 });
    expect(survivalRules.safeSeconds).toBe(4);
    expect(missileRules).toMatchObject({ cooldownSeconds: 1, volleyCounts: [2, 4, 6, 8], speed: 800, damage: 4 });
    expect(cannonRules).toMatchObject({ fanDegrees: 10, twinGap: 5, podSpread: 10, boltLength: 20 });
    expect(droneRules).toMatchObject({ volleySeconds: 0.4, guardRadius: 110, ramRadius: 50, ramSpeed: 2600 });
    expect(pacingRules).toEqual({ crowdLimit: 8, thinSky: 2, thinSeconds: 1.4, groundHp: 0.75, groundRate: 0.5 });
  });

  it("have a bomb take 15% of the Super Warden, the share Edward settled on 2026-12-28", () => {
    expect(bombDamage(false)).toBe(200);
    expect(bombDamage(true) / superWardenRules.hp).toBeCloseTo(0.15);
  });

  it("keep the outermost missile rail of the largest volley under the wing", () => {
    const rails = missileVolley(4).map(({ rail }) => Math.abs(rail.x));
    expect(Math.min(...rails)).toBe(wingRails.inner);
    expect(Math.max(...rails)).toBeLessThan(26);
  });
});
