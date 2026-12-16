import { afterEach, describe, expect, it } from "vitest";
import { applyEnemyValues, changedEnemyParams, defaultEnemyValues } from "./enemy-tuning";
import { stalkerRules } from "./stalker";

const shipped = { ...stalkerRules };

describe("enemy behavior tuning", () => {
  afterEach(() => Object.assign(stalkerRules, shipped));

  it("leaves the game's rules as they are when every value is the default", () => {
    applyEnemyValues(defaultEnemyValues());
    expect(stalkerRules).toEqual(shipped);
  });

  it("writes changed values onto the rules the game reads", () => {
    const values = defaultEnemyValues();
    values.stalker.count = 5;
    values.stalker.shotSpeed = 300;
    applyEnemyValues(values);
    expect(stalkerRules).toMatchObject({ count: 5, shotSpeed: 300, hp: shipped.hp });
  });

  it("lists only the values that differ from the game's", () => {
    const values = defaultEnemyValues();
    expect(changedEnemyParams("stalker", values.stalker)).toEqual([]);
    values.stalker.weave = 40;
    expect(changedEnemyParams("stalker", values.stalker).map((q) => q.key)).toEqual(["weave"]);
  });
});
