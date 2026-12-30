import { describe, expect, it } from "vitest";
import { newFighter, raiseWeapon, setWeapons } from "./fighter-state";
import { pinRules } from "./test-rules";

pinRules();

describe("the fighter's weapons", () => {
  it("start with the cannon and the missiles at level 1", () => {
    expect(newFighter()).toMatchObject({ cannonLevel: 1, missileLevel: 1 });
  });

  it("are both set by a loadout", () => {
    const fighter = newFighter();
    setWeapons(fighter, { cannon: 3, missiles: 2 });
    expect(fighter).toMatchObject({ cannonLevel: 3, missileLevel: 2 });
  });

  it("rise one level at a time, each on its own, and stop at level 4", () => {
    const fighter = newFighter();
    raiseWeapon(fighter, "missile");
    expect(fighter).toMatchObject({ cannonLevel: 1, missileLevel: 2 });
    raiseWeapon(fighter, "cannon");
    expect(fighter).toMatchObject({ cannonLevel: 2, missileLevel: 2 });
    setWeapons(fighter, { cannon: 4, missiles: 4 });
    raiseWeapon(fighter, "cannon");
    raiseWeapon(fighter, "missile");
    expect(fighter).toMatchObject({ cannonLevel: 4, missileLevel: 4 });
  });
});
