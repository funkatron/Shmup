import { describe, expect, it } from "vitest";
import {
  newPatrolState,
  patrolCondition,
  patrolFanAngles,
  patrolParams,
  patrolRules,
  patrolRulesFrom,
  stepPatrol,
  patrolEntrySeconds,
  patrolPosition,
  patrolRise,
} from "./patrol-warden";
import { sliderDefaults } from "./slider-param";

// The game's patrol update and condition before they moved here (build 3523b8d), kept verbatim
// without the drawing; `drop` stands for `this.patrol.displayHeight * 0.3`.
function oldCondition(hp: number) {
  const health = Math.min(1, Math.max(0, hp / 100));
  return { health, pace: 1 + (1 - health) * 0.7, cracked: hp <= 24 };
}
function oldUpdate(
  old: { age: number; phase: number; cooldown: number; x: number; y: number },
  hp: number,
  seconds: number,
  ship: { x: number; y: number },
  drop: number,
) {
  const boost = oldCondition(hp).pace;
  old.age += seconds;
  old.phase += seconds * 70 * boost;
  old.x = 180 + 108 * Math.sin(old.phase / 120);
  old.y = 140 + 55 * Math.sin(old.phase / 60) - 180 * (1 - Math.min(1, old.age / 1.5));
  old.cooldown -= seconds * boost;
  if (old.age >= 1.5 && old.cooldown <= 0) {
    old.cooldown = 1 / 0.75;
    const x = old.x,
      y = old.y + drop;
    const aim = Math.atan2(ship.y - y, ship.x - x);
    return Array.from({ length: 5 }, (_, i) => aim + ((i / 4 - 0.5) * 70 * Math.PI) / 180);
  }
  return undefined;
}

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = {
  ...patrolRules,
  hp: 100,
  bob: 55,
  height: 140,
  pace: 70,
  interval: 1 / 0.75,
  shots: 5,
  fanSpread: 70,
  shotSpeed: 220,
  rage: 70,
  firstShot: 1.5,
};

describe("Warden patrol", () => {
  it("flies, rages and fires exactly as before while it takes damage, once it is on its patrol", () => {
    const drop = 25.208423515647848;
    const now = newPatrolState(previousRules);
    const before = { age: 0, phase: 0, cooldown: 1.5, x: 180, y: -40 };
    let fans = 0;
    for (let frame = 0; frame < 60 * 30; frame++) {
      const hp = Math.max(0, 100 - Math.floor(frame / 20));
      const ship = { x: 180 + 150 * Math.sin(frame / 71), y: 470 - 40 * Math.cos(frame / 37) };
      const step = stepPatrol(now, 1 / 60, patrolCondition(hp, previousRules).health, ship, drop, previousRules);
      const fan = oldUpdate(before, hp, 1 / 60, ship, drop);
      expect(now).toEqual({ age: before.age, phase: before.phase, cooldown: before.cooldown });
      // It used to drop in from above; now it climbs out of a hangar, so only the patrol itself is the same.
      if (now.age >= patrolEntrySeconds) expect([step.x, step.y]).toEqual([before.x, before.y]);
      expect(step.fan).toEqual(fan);
      expect(patrolCondition(hp, previousRules)).toEqual(oldCondition(hp));
      if (fan) fans++;
    }
    expect(fans).toBeGreaterThan(15);
  });

  it("holds fire until it has climbed onto its patrol, however short its first wait", () => {
    const rules = { ...patrolRules, firstShot: 0.3 };
    const state = newPatrolState(rules);
    const ship = { x: 180, y: 470 };
    const fired: number[] = [];
    for (let frame = 1; frame <= 120; frame++) if (stepPatrol(state, 1 / 60, 1, ship, 25, rules).fan) fired.push(frame);
    // One fan, on the frame its 1.5 s climb ends (90 steps of 1/60 s add up to a hair under 1.5).
    expect(fired).toHaveLength(1);
    expect(fired[0]).toBeGreaterThanOrEqual(90);
    expect(fired[0]).toBeLessThanOrEqual(91);
  });

  it("climbs from its hangar onto its patrol, growing to full size, without a jump", () => {
    const launch = { x: 170, y: 120 };
    const state = newPatrolState();
    let last = { ...patrolPosition(0, 0, patrolRules, launch), size: patrolRise(0) };
    expect(last).toMatchObject(launch);
    expect(last.size).toBeLessThan(0.7);
    for (let frame = 0; frame < 120; frame++) {
      const { x, y } = stepPatrol(state, 1 / 60, 1, { x: 180, y: 400 }, 25, patrolRules, launch);
      const size = patrolRise(state.age);
      expect(Math.hypot(x - last.x, y - last.y)).toBeLessThan(6);
      expect(size).toBeGreaterThanOrEqual(last.size);
      last = { x, y, size };
    }
    expect(last.size).toBe(1);
  });

  it("shows a fresh Warden a full bar, an even pace and a whole hull", () => {
    expect(patrolCondition(200)).toEqual({ health: 1, pace: 1, cracked: false });
  });

  it("halves the bar and quickens the pace at 100 HP", () => {
    const half = patrolCondition(100);
    expect(half.health).toBeCloseTo(0.5, 6);
    expect(half.pace).toBeCloseTo(1.125, 6);
    expect(half.cracked).toBe(false);
  });

  it("cracks the hull at 48 HP and not at 49", () => {
    expect(patrolCondition(49).cracked).toBe(false);
    expect(patrolCondition(48).cracked).toBe(true);
  });

  it("empties the bar and reaches the fastest pace at 0 HP", () => {
    const spent = patrolCondition(0);
    expect(spent.health).toBe(0);
    expect(spent.pace).toBeCloseTo(1.25, 6);
  });

  it("measures health, rage and cracks against tuned hit points", () => {
    const rules = { ...patrolRules, hp: 300, rage: 100 };
    expect(patrolCondition(150, rules)).toMatchObject({ health: 0.5, pace: 1.5, cracked: false });
    expect(patrolCondition(72, rules).cracked).toBe(true);
  });

  it("fires a single shot straight at the fighter when tuned to one", () => {
    expect(patrolFanAngles(1, { ...patrolRules, shots: 1 })).toEqual([1]);
  });

  it("rebuilds the game's rules from the slider defaults", () => {
    expect(patrolRulesFrom(sliderDefaults(patrolParams))).toEqual(patrolRules);
  });
});
