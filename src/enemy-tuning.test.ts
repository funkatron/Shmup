import { afterEach, describe, expect, it } from "vitest";
import { applyEnemyValues, changedEnemyParams, defaultEnemyValues } from "./enemy-tuning";
import { raiderRules } from "./raider";
import { stalkerRules } from "./stalker";
import { strikerRules } from "./striker";

const shipped = { ...stalkerRules };
const shippedStrikers = { ...strikerRules };
const shippedRaider = { ...raiderRules };

describe("enemy behavior tuning", () => {
  afterEach(() => {
    Object.assign(stalkerRules, shipped);
    Object.assign(strikerRules, shippedStrikers);
    Object.assign(raiderRules, shippedRaider);
  });

  it("leaves the game's rules as they are when every value is the default", () => {
    applyEnemyValues(defaultEnemyValues());
    expect(stalkerRules).toEqual(shipped);
    expect(strikerRules).toEqual(shippedStrikers);
    expect(raiderRules).toEqual(shippedRaider);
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
  });

  it("lists only the values that differ from the game's", () => {
    const values = defaultEnemyValues();
    expect(changedEnemyParams("stalker", values.stalker)).toEqual([]);
    values.stalker.weave = 40;
    expect(changedEnemyParams("stalker", values.stalker).map((q) => q.key)).toEqual(["weave"]);
  });
});
