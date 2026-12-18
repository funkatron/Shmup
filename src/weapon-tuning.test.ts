import { afterEach, describe, expect, it } from "vitest";
import { cannonRules } from "./cannon-fire";
import { droneRules } from "./drone-fire";
import { missileRules } from "./missile-flight";
import { playfieldHeight } from "./resolution";
import {
  applyWeaponValues,
  cannonRulesFrom,
  changedWeaponParams,
  defaultWeaponValues,
  droneRulesFrom,
  missileRulesFrom,
  weaponIds,
  weaponParams,
  weaponValueText,
} from "./weapon-tuning";

const shipped = {
  missiles: structuredClone(missileRules),
  cannon: structuredClone(cannonRules),
  drones: structuredClone(droneRules),
};
const find = (weapon: (typeof weaponIds)[number], key: string) => weaponParams[weapon].find((q) => q.key === key)!;

describe("weapon tuning", () => {
  afterEach(() => {
    Object.assign(missileRules, structuredClone(shipped.missiles));
    Object.assign(cannonRules, structuredClone(shipped.cannon));
    Object.assign(droneRules, structuredClone(shipped.drones));
  });

  it("turns the default slider values back into the game's own rules", () => {
    const values = defaultWeaponValues();
    const missiles = missileRulesFrom(values.missiles);
    for (const key of Object.keys(shipped.missiles) as (keyof typeof shipped.missiles)[]) {
      if (typeof shipped.missiles[key] === "number") expect(missiles[key]).toBeCloseTo(shipped.missiles[key] as number);
      else expect(missiles[key]).toEqual(shipped.missiles[key]);
    }
    expect(cannonRulesFrom(values.cannon)).toEqual(shipped.cannon);
    const drones = droneRulesFrom(values.drones);
    expect(drones.speedShare).toBeCloseTo(shipped.drones.speedShare);
    expect(drones.lengthShare).toBeCloseTo(shipped.drones.lengthShare);
    expect(drones.volleySeconds).toBe(shipped.drones.volleySeconds);
    expect(drones.damage).toBe(shipped.drones.damage);
    for (const key of [
      "guardRadius",
      "guardVolleySeconds",
      "guardBeamScale",
      "guardTurnScale",
      "ramRadius",
      "ramSpeed",
    ] as const)
      expect(drones[key], key).toBeCloseTo(shipped.drones[key]);
  });

  it("keeps every default inside its slider's range", () => {
    for (const id of weaponIds)
      for (const q of weaponParams[id]) {
        expect(q.def, `${id} ${q.key}`).toBeGreaterThanOrEqual(q.min);
        expect(q.def, `${id} ${q.key}`).toBeLessThanOrEqual(q.max);
      }
  });

  it("gives each slider of a weapon its own key", () => {
    for (const id of weaponIds) {
      const keys = weaponParams[id].map((q) => q.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("converts slider units to rule units", () => {
    const values = defaultWeaponValues();
    expect(missileRulesFrom({ ...values.missiles, launchShare: 50, fireOnLock: 0 })).toMatchObject({
      launchSpeedShare: 0.5,
      fireOnLock: false,
    });
    expect(droneRulesFrom({ ...values.drones, length: playfieldHeight / 4 }).lengthShare).toBeCloseTo(0.25);
  });

  it("writes applied values onto the rules the game reads", () => {
    const values = defaultWeaponValues();
    values.cannon.rate = 12;
    values.missiles.count4 = 9;
    values.drones.damage = 5;
    applyWeaponValues(values);
    expect(cannonRules.shotsPerSecond).toBe(12);
    expect(missileRules.volleyCounts[3]).toBe(9);
    expect(droneRules.damage).toBe(5);
    // The pod geometry has no slider, so applying leaves it alone.
    expect(cannonRules.podDrop).toBe(shipped.cannon.podDrop);
  });

  it("lists only the values that differ from the game's", () => {
    const values = defaultWeaponValues();
    expect(changedWeaponParams("cannon", values.cannon)).toEqual([]);
    values.cannon.fan = 10;
    expect(changedWeaponParams("cannon", values.cannon).map((q) => q.key)).toEqual(["fan"]);
  });

  it("shows values with their units", () => {
    expect(weaponValueText(find("cannon", "rate"), 8)).toBe("8/s");
    expect(weaponValueText(find("cannon", "length"), 41)).toBe("41 px");
    expect(weaponValueText(find("missiles", "lifetime"), 2.86)).toBe("2.86 s");
    expect(weaponValueText(find("missiles", "damage"), 3)).toBe("3");
    expect(weaponValueText(find("missiles", "fireOnLock"), 1)).toBe("On");
    expect(weaponValueText(find("missiles", "fireOnLock"), 0)).toBe("Off");
  });
});
