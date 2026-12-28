import { describe, expect, it } from "vitest";
import { fighterSpeed, gearNotice, middleGear, nextGear } from "./speed-control";
import { flightSpeed } from "./steering";

const rules = { shotRadius: 16, gearLow: 100, gearHigh: 300 };

describe("the gears", () => {
  it("step middle, high, low and round again", () => {
    const flown = [middleGear];
    for (let press = 0; press < 3; press++) flown.push(nextGear(flown[press]));
    expect(flown.map((gear) => fighterSpeed(gear, rules))).toEqual([flightSpeed, 300, 100, flightSpeed]);
  });

  it("show as one to three chevrons", () => {
    expect(gearNotice(middleGear)).toBe("SPEED >>");
    expect(gearNotice(nextGear(middleGear))).toBe("SPEED >>>");
    expect(gearNotice(nextGear(nextGear(middleGear)))).toBe("SPEED >");
  });
});
