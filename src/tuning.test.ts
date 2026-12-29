import { describe, expect, it } from "vitest";
import { defaultSpeeds, enemyWidths } from "./encounters";
import { maxWeaponLevel } from "./rules";
import {
  defaultLoadout,
  defaultTuning,
  fullLoadout,
  readTuning,
  startingLoadout,
  tuningLimits,
  tuningSummary,
} from "./tuning";

describe("reading saved tuning", () => {
  it("starts from the adopted striker speed, so play and Reset use ×1.35", () => {
    expect(defaultTuning.speeds.striker).toBe(1.35);
    expect(readTuning(null).speeds.striker).toBe(1.35);
    expect(tuningSummary(defaultTuning, "abc1234")).toContain("Changed: none");
    const slower = { ...defaultTuning, speeds: { ...defaultTuning.speeds, striker: 1 } };
    expect(tuningSummary(slower, "abc1234")).toContain("striker speed ×1 (default ×1.35)");
  });

  it("falls back to the defaults when nothing is saved or the text is not JSON", () => {
    expect(readTuning(null)).toEqual(defaultTuning);
    expect(readTuning("not json")).toEqual(defaultTuning);
    expect(readTuning("[1,2]")).toEqual(defaultTuning);
  });

  it("keeps saved values and fills in missing ones", () => {
    const tuning = readTuning(JSON.stringify({ widths: { frigate: 72 }, speeds: { striker: 1.5 } }));
    expect(tuning.widths.frigate).toBe(72);
    expect(tuning.widths.scout).toBe(enemyWidths.scout);
    expect(tuning.speeds.striker).toBe(1.5);
    expect(tuning.speeds.scout).toBe(defaultSpeeds.scout);
  });

  it("clamps out-of-range values and ignores ones that are not numbers", () => {
    const tuning = readTuning(
      JSON.stringify({
        widths: { scout: 1000, raider: "big" },
        speeds: { carrier: 0.1 },
      }),
    );
    expect(tuning.widths.scout).toBe(tuningLimits.width.max);
    expect(tuning.widths.raider).toBe(enemyWidths.raider);
    expect(tuning.speeds.carrier).toBe(tuningLimits.speed.min);
  });

  // The join sliders went when the pass script was written by hand (2026-12-28); old saves still hold them.
  it("ignores join passes saved by an older build", () => {
    const old = JSON.stringify({ joins: { raider: 9, valleyReaper: 3 }, widths: { frigate: 72 } });
    expect(readTuning(old)).toEqual({ ...defaultTuning, widths: { ...defaultTuning.widths, frigate: 72 } });
    expect(readTuning(old)).not.toHaveProperty("joins");
  });
});

describe("the text to paste in chat", () => {
  it("says when every value is the default", () => {
    expect(tuningSummary(defaultTuning, "abc1234")).toContain("Changed: none");
  });

  it("lists each changed value with its default", () => {
    const tuning = {
      ...defaultTuning,
      widths: { ...defaultTuning.widths, frigate: 80 },
    };
    const text = tuningSummary(tuning, "abc1234");
    expect(text).toContain("abc1234");
    expect(text).toContain("frigate size 80 (default 86)");
    expect(text).not.toContain("scout size");
  });
});

describe("the fighter's loadout and invulnerability", () => {
  it("starts a normal flight with the cannon at level 1, nothing else, and hits that count", () => {
    expect(defaultTuning.loadout).toEqual({ cannon: 1, missiles: 0, drones: 0 });
    expect(defaultTuning.invulnerable).toBe(false);
    expect(startingLoadout(null, defaultTuning)).toEqual(defaultLoadout);
  });

  it("keeps a saved loadout and the invulnerable switch", () => {
    const tuning = readTuning(JSON.stringify({ loadout: { cannon: 3, drones: 2 }, invulnerable: true }));
    expect(tuning.loadout).toEqual({ cannon: 3, missiles: 0, drones: 2 });
    expect(tuning.invulnerable).toBe(true);
    expect(startingLoadout(null, tuning)).toEqual(tuning.loadout);
  });

  it("clamps and rounds loadout levels, and keeps the cannon firing", () => {
    const tuning = readTuning(JSON.stringify({ loadout: { cannon: 0, missiles: 9, drones: 2.4 } }));
    expect(tuning.loadout).toEqual({ cannon: tuningLimits.cannon.min, missiles: maxWeaponLevel, drones: 2 });
    expect(tuningLimits.cannon.min).toBe(1);
  });

  it("turns invulnerability on only for a saved true", () => {
    for (const saved of [1, "true", "yes", null])
      expect(readTuning(JSON.stringify({ invulnerable: saved })).invulnerable).toBe(false);
  });

  it("shows hit areas only for a saved true", () => {
    expect(defaultTuning.hitAreas).toBe(false);
    expect(readTuning(JSON.stringify({ hitAreas: true })).hitAreas).toBe(true);
    for (const saved of [1, "true", null]) expect(readTuning(JSON.stringify({ hitAreas: saved })).hitAreas).toBe(false);
    expect(tuningSummary({ ...defaultTuning, hitAreas: true }, "abc1234")).toContain(
      "hit areas shown (default hidden)",
    );
    expect(tuningSummary(defaultTuning, "abc1234")).not.toContain("hit areas");
  });

  it("starts with everything at the top level with ?loadout=max, whatever is tuned", () => {
    expect(startingLoadout("max", defaultTuning)).toEqual({
      cannon: maxWeaponLevel,
      missiles: maxWeaponLevel,
      drones: maxWeaponLevel,
    });
    expect(startingLoadout("max", readTuning(JSON.stringify({ loadout: { drones: 1 } })))).toEqual(fullLoadout);
    expect(startingLoadout("lots", defaultTuning)).toEqual(defaultLoadout);
  });

  it("lists a changed loadout and invulnerability in the text to paste", () => {
    const text = tuningSummary(
      { ...defaultTuning, loadout: { cannon: 4, missiles: 2, drones: 0 }, invulnerable: true },
      "abc1234",
    );
    expect(text).toContain("cannon level 4 (default 1)");
    expect(text).toContain("missile level 2 (default 0)");
    expect(text).not.toContain("drones");
    expect(text).toContain("invulnerable on (default off)");
  });

  it("reads saved weapon values, clamping them and ignoring unknown or malformed ones", () => {
    const tuning = readTuning(
      JSON.stringify({ weapons: { cannon: { rate: 12, speed: 99999, damage: "3", nonsense: 4 }, drones: 7 } }),
    );
    expect(tuning.weapons.cannon.rate).toBe(12);
    expect(tuning.weapons.cannon.speed).toBe(2400);
    expect(tuning.weapons.cannon.damage).toBe(defaultTuning.weapons.cannon.damage);
    expect(tuning.weapons.cannon).not.toHaveProperty("nonsense");
    expect(tuning.weapons.drones).toEqual(defaultTuning.weapons.drones);
    expect(tuning.weapons.missiles).toEqual(defaultTuning.weapons.missiles);
  });

  it("leaves the defaults alone when a read tuning's weapon values change", () => {
    const tuning = readTuning(null);
    const shipped = defaultTuning.weapons.cannon.rate;
    tuning.weapons.cannon.rate = shipped + 1;
    expect(defaultTuning.weapons.cannon.rate).toBe(shipped);
  });

  it("lists changed weapon values in the summary with their units", () => {
    const tuning = readTuning(JSON.stringify({ weapons: { drones: { damage: 5 }, missiles: { fireOnLock: 0 } } }));
    const summary = tuningSummary(tuning, "abc1234");
    expect(summary).toContain(
      `- Drone lasers: Damage to each enemy a beam passes through: 5 (default ${defaultTuning.weapons.drones.damage})`,
    );
    expect(summary).toContain("- Missiles: Fire by itself while a lock is held: Off (default On)");
  });

  it("reads saved enemy behavior values, clamping them and keeping defaults for the rest", () => {
    const tuning = readTuning(JSON.stringify({ enemies: { stalker: { count: 5, hp: 999, shots: "4" } } }));
    expect(tuning.enemies.stalker.count).toBe(5);
    expect(tuning.enemies.stalker.hp).toBe(20);
    expect(tuning.enemies.stalker.shots).toBe(defaultTuning.enemies.stalker.shots);
  });

  it("lists changed enemy behavior values in the summary", () => {
    const tuning = readTuning(JSON.stringify({ enemies: { stalker: { interval: 1.5 } } }));
    expect(tuningSummary(tuning, "abc1234")).toContain("- Stalkers: Time between fans: 1.5 s (default 3 s)");
  });

  it("loads tuning saved before the fighter's trials existed", () => {
    const tuning = readTuning(JSON.stringify({ loadout: { cannon: 3 } }));
    expect(tuning.loadout.cannon).toBe(3);
    expect(tuning.fighter).toEqual(defaultTuning.fighter);
  });

  it("ignores the speed control and slow speed saved while they were trials", () => {
    for (const trial of [{ speedControl: 0 }, { speedControl: 2 }, { speedMode: 0 }, { speedMode: 2, slow: 25 }]) {
      const { fighter } = readTuning(JSON.stringify({ fighter: { ...trial, shotRadius: 8 } }));
      expect(fighter).toEqual({ ...defaultTuning.fighter, shotRadius: 8 });
    }
  });

  it("reads saved fighter trial values, clamping them and keeping defaults for the rest", () => {
    const { fighter } = readTuning(JSON.stringify({ fighter: { shotRadius: 0, gearHigh: 9999, gearLow: "90" } }));
    expect(fighter).toEqual({ ...defaultTuning.fighter, shotRadius: 2, gearHigh: 360 });
  });

  it("lists changed fighter trial values in the summary", () => {
    const summary = tuningSummary(readTuning(JSON.stringify({ fighter: { shotRadius: 8 } })), "abc1234");
    expect(summary).toContain("- Fighter: Enemy shots hit within: 8 px (default 16 px)");
    expect(summary).not.toContain("Low gear");
  });

  it("loads tuning saved before the pacing slider, clamps and rounds a saved limit, and lists a change", () => {
    expect(readTuning(JSON.stringify({ survival: { lives: 5 } })).pacing).toEqual({
      crowdLimit: 12,
      thinSky: 3,
      quietSeconds: 1,
      groundHp: 100,
      groundRate: 100,
    });
    expect(readTuning(JSON.stringify({ pacing: { crowdLimit: 99 } })).pacing.crowdLimit).toBe(30);
    expect(readTuning(JSON.stringify({ pacing: { crowdLimit: 7.6 } })).pacing.crowdLimit).toBe(8);
    expect(readTuning(JSON.stringify({ pacing: { quietSeconds: 2.4 } })).pacing.quietSeconds).toBe(2.4);
    const summary = tuningSummary(readTuning(JSON.stringify({ pacing: { crowdLimit: 8 } })), "abc1234");
    expect(summary).toContain("Pacing: Ships flying that hold the next pass back: 8 (default 12)");
  });

  it("loads tuning saved before the sound sliders, clamps saved levels, and lists a change", () => {
    expect(readTuning(JSON.stringify({ survival: { lives: 5 } })).sound).toEqual({
      enemyFire: 100,
      fighterHit: 100,
      enemyHit: 100,
    });
    const { sound } = readTuning(JSON.stringify({ sound: { enemyFire: 900, fighterHit: "loud" } }));
    expect(sound).toEqual({ enemyFire: 200, fighterHit: 100, enemyHit: 100 });
    const summary = tuningSummary(readTuning(JSON.stringify({ sound: { enemyFire: 150 } })), "abc1234");
    expect(summary).toContain("Sound: Enemy fire: 150% (default 100%)");
  });

  it("loads tuning saved before the survival sliders, clamps saved survival values, and lists a change", () => {
    expect(readTuning(JSON.stringify({ fighter: { shotRadius: 8 } })).survival).toEqual({
      lives: 3,
      safe: 2.5,
      shotSpeed: 100,
      bombs: 1,
      bombDamage: 75,
      continues: 10,
    });
    const { survival } = readTuning(
      JSON.stringify({ survival: { lives: 99, safe: 0, shotSpeed: "70", bombs: 9, bombDamage: 0, continues: 3 } }),
    );
    expect(survival).toEqual({ lives: 9, safe: 0.5, shotSpeed: 100, bombs: 3, bombDamage: 25, continues: 3 });
    const summary = tuningSummary(readTuning(JSON.stringify({ survival: { lives: 5 } })), "abc1234");
    expect(summary).toContain("Survival: Lives at the start: 5 (default 3)");
    const limited = tuningSummary(readTuning(JSON.stringify({ survival: { continues: 2 } })), "abc1234");
    expect(limited).toContain("Survival: Continues: 2 (default Unlimited)");
  });
});
