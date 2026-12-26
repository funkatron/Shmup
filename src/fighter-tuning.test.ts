import { afterEach, describe, expect, it } from "vitest";
import {
  applyFighterValues,
  changedFighterParams,
  defaultFighterValues,
  fighterRules,
  fighterRulesFrom,
  speedControls,
} from "./fighter-tuning";

const shipped = { ...fighterRules };

describe("fighter tuning", () => {
  afterEach(() => {
    Object.assign(fighterRules, shipped);
  });

  it("ships a 16 px hit radius and gears", () => {
    expect(fighterRules.shotRadius).toBe(16);
    expect(fighterRules.speedControl).toBe(speedControls.gears);
  });

  it("leaves the game's rules as they are when every value is the default", () => {
    expect(fighterRulesFrom(defaultFighterValues())).toEqual(shipped);
  });

  it("writes changed values onto the rules the game reads", () => {
    applyFighterValues({ ...defaultFighterValues(), shotRadius: 8, speedControl: speedControls.holdToSlow, slow: 40 });
    expect(fighterRules).toMatchObject({ shotRadius: 8, speedControl: 2, slowShare: 0.4, gearLow: shipped.gearLow });
  });

  it("lists only the values that differ from the game's", () => {
    expect(changedFighterParams(defaultFighterValues())).toEqual([]);
    const changed = changedFighterParams({ ...defaultFighterValues(), gearHigh: 300 });
    expect(changed.map((q) => q.key)).toEqual(["gearHigh"]);
  });
});
