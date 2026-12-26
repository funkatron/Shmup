import { describe, expect, it } from "vitest";
import { hitOutcome, newFighter, raiseWeapon, setWeapons } from "./fighter-state";

describe("the fighter's weapons", () => {
  it("start with the cannon at level 1 and no missiles", () => {
    expect(newFighter()).toMatchObject({ cannonLevel: 1, missileLevel: 0 });
  });

  it("are both set by a loadout", () => {
    const fighter = newFighter();
    setWeapons(fighter, { cannon: 3, missiles: 2 });
    expect(fighter).toMatchObject({ cannonLevel: 3, missileLevel: 2 });
  });

  it("rise one level at a time, each on its own, and stop at level 4", () => {
    const fighter = newFighter();
    raiseWeapon(fighter, "missile");
    expect(fighter).toMatchObject({ cannonLevel: 1, missileLevel: 1 });
    raiseWeapon(fighter, "cannon");
    expect(fighter).toMatchObject({ cannonLevel: 2, missileLevel: 1 });
    setWeapons(fighter, { cannon: 4, missiles: 4 });
    raiseWeapon(fighter, "cannon");
    raiseWeapon(fighter, "missile");
    expect(fighter).toMatchObject({ cannonLevel: 4, missileLevel: 4 });
  });
});

describe("hitOutcome", () => {
  it.each(["shot", "blade", "beam"] as const)("takes no score for a %s and does not count it as terrain", (source) => {
    expect(hitOutcome(source, 10000, false)).toEqual({ terrain: false, scoreCost: 0 });
  });

  it("takes 250 points for terrain, and never more than the score", () => {
    expect(hitOutcome("terrain", 10000, false)).toEqual({ terrain: true, scoreCost: 250 });
    expect(hitOutcome("terrain", 100, false).scoreCost).toBe(100);
    expect(hitOutcome("terrain", 0, false).scoreCost).toBe(0);
  });

  it("still counts a terrain hit while invulnerable, at no cost", () => {
    expect(hitOutcome("terrain", 10000, true)).toEqual({ terrain: true, scoreCost: 0 });
  });
});
