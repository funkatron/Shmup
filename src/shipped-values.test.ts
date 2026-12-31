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
import { groundKinds } from "./ground-kinds";
import { groundDrive } from "./ground-script";
import { missileRules, missileVolley, wingRails } from "./missile-flight";
import { applyPacingValues, defaultPacingValues, pacingRules } from "./pacing";
import { patrolRules } from "./patrol-warden";
import { raiderRules } from "./raider";
import { reaperRules } from "./reaper";
import { samMissile, samRules } from "./sam";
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
    expect(enemyWidths).toEqual({ scout: 24, raider: 60, striker: 26, stalker: 64, carrier: 54, frigate: 60 });
    expect(defaultSpeeds).toEqual({
      scout: 1.3,
      raider: 1,
      striker: 1.35,
      stalker: 1.95,
      carrier: 0.75,
      frigate: 0.9,
    });
    expect(scoutRules).toMatchObject({ rateLeft: 160, rateRight: 170, fanShots: 0, safe: 150 });
    expect(raiderRules).toMatchObject({ hp: 12, duration: 10, pace: 1.3, sweep: 120, top: 30, dive: 200 });
    expect(raiderRules).toMatchObject({ firstShot: 4, interval: 4, shotSpeed: 130 });
    expect(carrierRules).toMatchObject({ height: 140 });
    expect(frigateRules).toMatchObject({ hp: 20, sweep: 80, pace: 200, height: 95, firstSalvo: 3, interval: 4 });
    expect(frigateRules).toMatchObject({ missiles: 3, spread: 20, missileSpeed: 230 });
    expect(strikerRules).toMatchObject({ count: 7, duration: 10, lane: 40, vee: 22, height: 80, weave: 15 });
    expect(strikerRules).toMatchObject({ firstShot: 5, stagger: 0.34, interval: 5, shotSpeed: 110 });
    expect(stalkerRules).toMatchObject({ hp: 16, spread: 60, stack: 50, firstShot: 1, shots: 3, shotSpeed: 130 });
    expect(stalkerRules).toMatchObject({ duration: 10, weave: 65, stagger: 0.7, interval: 6 });
    expect(reaperRules).toMatchObject({ hp: 100, sweep: 160, top: 40, dive: 110, pace: 2.43, closing: 150 });
    expect(reaperRules).toMatchObject({
      firstShot: 4,
      interval: 3,
      bladeEvery: 1,
      bladeAim: 1.25,
      bladeSweep: 0.45,
      bladeArc: 30,
      bladeLength: 145,
      bladeFold: 3.55,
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

  // From the enemy behavior tool on build c2f2f3d, 2026-12-30.
  it("are Edward's for the ground enemies", () => {
    const { flak, tank, sam, gunboat, engine, guns, cannon } = groundKinds;
    expect([flak.hp, tank.hp, sam.hp, gunboat.hp, engine.hp, guns.hp, cannon.hp]).toEqual([6, 8, 10, 10, 5, 5, 8]);
    expect(groundDrive).toEqual({ flak: 0, tank: 12, sam: 8, gunboat: 1, engine: 6, guns: 6, cannon: 6 });
    expect(flak.gun?.rules).toMatchObject({ charge: 0.65, shots: 1, shotSpeed: 160 });
    expect(tank.gun?.rules).toMatchObject({ shotSpeed: 170, burst: 1 });
    expect(gunboat.gun?.rules).toMatchObject({ firstShot: 1.1, charge: 0.7, shots: 1, shotSpeed: 130, burst: 2 });
    expect(guns.gun?.rules).toMatchObject({ turn: 125, firstShot: 1, shots: 1, shotSpeed: 150 });
    expect(cannon.gun?.rules).toMatchObject({ firstShot: 1, shots: 1, fanSpread: 6, shotSpeed: 120, burst: 2 });
    expect(samRules).toMatchObject({ firstDrive: 1.3, drive: 0.9, missiles: 3, gap: 0.2 });
    expect(samMissile.course.seek.seconds).toBe(1);
  });

  it("are Edward's for the fighter", () => {
    expect(defaultTuning.loadout).toEqual({ cannon: 1, missiles: 1, drones: 1 });
    expect(survivalRules.safeSeconds).toBe(4);
    expect(missileRules).toMatchObject({ cooldownSeconds: 1, volleyCounts: [2, 4, 6, 8], speed: 800, damage: 4 });
    expect(cannonRules).toMatchObject({ fanDegrees: 10, twinGap: 5, podSpread: 10, boltLength: 20 });
    expect(droneRules).toMatchObject({ volleySeconds: 0.4, guardRadius: 110, ramRadius: 50, ramSpeed: 2600 });
    expect(pacingRules).toEqual({ crowdLimit: 8, thinSky: 2, thinSeconds: 1.4, groundHp: 0.75, groundRate: 0.5 });
  });

  // From the Tune panel on build 4ebad32, 2026-12-31.
  it("are Edward's for the sound", () => {
    expect(defaultSoundValues()).toEqual({ enemyFire: 70, fighterHit: 110, enemyHit: 70, explosion: 130, music: 130 });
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
