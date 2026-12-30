import { afterEach, describe, expect, it } from "vitest";
import {
  applyFighterValues,
  changedFighterParams,
  defaultFighterValues,
  fighterRules,
  fighterRulesFrom,
} from "./fighter-tuning";

const shipped = { ...fighterRules };

describe("fighter tuning", () => {
  afterEach(() => {
    Object.assign(fighterRules, shipped);
  });

  it("ships Edward's 8 px hit radius and gear speeds", () => {
    expect(fighterRules).toEqual({ shotRadius: 8, gearLow: 200, gearHigh: 360 });
  });

  it("leaves the game's rules as they are when every value is the default", () => {
    expect(fighterRulesFrom(defaultFighterValues())).toEqual(shipped);
  });

  it("writes changed values onto the rules the game reads", () => {
    applyFighterValues({ ...defaultFighterValues(), shotRadius: 9, gearHigh: 300 });
    expect(fighterRules).toMatchObject({ shotRadius: 9, gearHigh: 300, gearLow: shipped.gearLow });
  });

  it("lists only the values that differ from the game's", () => {
    expect(changedFighterParams(defaultFighterValues())).toEqual([]);
    const changed = changedFighterParams({ ...defaultFighterValues(), gearHigh: 300 });
    expect(changed.map((q) => q.key)).toEqual(["gearHigh"]);
  });
});
