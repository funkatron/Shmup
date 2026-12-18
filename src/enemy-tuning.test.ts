import { afterEach, describe, expect, it } from "vitest";
import { applyEnemyValues, changedEnemyParams, defaultEnemyValues } from "./enemy-tuning";
import { carrierRules } from "./carrier";
import { reaperRules } from "./reaper";
import { bastionRules } from "./bastion";
import { patrolRules } from "./patrol-warden";
import { superWardenRules } from "./super-warden";
import { scoutRules } from "./scout";
import { frigateRules } from "./frigate";
import { raiderRules } from "./raider";
import { stalkerRules } from "./stalker";
import { strikerRules } from "./striker";

const shipped = { ...stalkerRules };
const shippedStrikers = { ...strikerRules };
const shippedRaider = { ...raiderRules };
const shippedFrigate = { ...frigateRules };
const shippedCarrier = { ...carrierRules };
const shippedScouts = { ...scoutRules };
const shippedReaper = { ...reaperRules };
const shippedBastion = { ...bastionRules };
const shippedPatrol = { ...patrolRules };
const shippedBoss = { ...superWardenRules };

describe("enemy behavior tuning", () => {
  afterEach(() => {
    Object.assign(stalkerRules, shipped);
    Object.assign(strikerRules, shippedStrikers);
    Object.assign(raiderRules, shippedRaider);
    Object.assign(frigateRules, shippedFrigate);
    Object.assign(carrierRules, shippedCarrier);
    Object.assign(scoutRules, shippedScouts);
    Object.assign(reaperRules, shippedReaper);
    Object.assign(bastionRules, shippedBastion);
    Object.assign(patrolRules, shippedPatrol);
    Object.assign(superWardenRules, shippedBoss);
  });

  it("leaves the game's rules as they are when every value is the default", () => {
    applyEnemyValues(defaultEnemyValues());
    expect(stalkerRules).toEqual(shipped);
    expect(strikerRules).toEqual(shippedStrikers);
    expect(raiderRules).toEqual(shippedRaider);
    expect(frigateRules).toEqual(shippedFrigate);
    expect(carrierRules).toEqual(shippedCarrier);
    expect(scoutRules).toEqual(shippedScouts);
    expect(reaperRules).toEqual(shippedReaper);
    expect(bastionRules).toEqual(shippedBastion);
    expect(patrolRules).toEqual(shippedPatrol);
    expect(superWardenRules).toEqual(shippedBoss);
  });

  it("writes changed values onto the rules the game reads", () => {
    const values = defaultEnemyValues();
    values.stalker.count = 5;
    values.stalker.shotSpeed = 300;
    applyEnemyValues(values);
    expect(stalkerRules).toMatchObject({ count: 5, shotSpeed: 300, hp: shipped.hp });
    expect(strikerRules).toEqual(shippedStrikers);
    values.striker.interval = 2;
    applyEnemyValues(values);
    expect(strikerRules.interval).toBe(2);
    values.raider.shots = 3;
    applyEnemyValues(values);
    expect(raiderRules).toMatchObject({ shots: 3, interval: shippedRaider.interval });
    values.frigate.missiles = 6;
    applyEnemyValues(values);
    expect(frigateRules).toMatchObject({ missiles: 6, hp: shippedFrigate.hp });
    values.carrier.hp = 4;
    applyEnemyValues(values);
    expect(carrierRules).toMatchObject({ hp: 4, rate: shippedCarrier.rate });
    values.scout.fanShots = 5;
    applyEnemyValues(values);
    expect(scoutRules).toMatchObject({ fanShots: 5, fanSpread: shippedScouts.fanSpread });
    values.reaper.bladeEvery = 2;
    values.bastion.guns = 1;
    values.patrol.hp = 150;
    values.boss.beamArc = 60;
    applyEnemyValues(values);
    expect(reaperRules).toMatchObject({ bladeEvery: 2, hp: shippedReaper.hp });
    expect(bastionRules).toMatchObject({ guns: 1, shots: shippedBastion.shots });
    expect(patrolRules).toMatchObject({ hp: 150, rage: shippedPatrol.rage });
    expect(superWardenRules).toMatchObject({ beamArc: 60, hp: shippedBoss.hp });
  });

  it("lists only the values that differ from the game's", () => {
    const values = defaultEnemyValues();
    expect(changedEnemyParams("stalker", values.stalker)).toEqual([]);
    values.stalker.weave = 45;
    expect(changedEnemyParams("stalker", values.stalker).map((q) => q.key)).toEqual(["weave"]);
  });
});
