import { describe, expect, it } from "vitest";
import { speedControls } from "./fighter-tuning";
import { fighterSpeed, gearNotice, middleGear, nextGear } from "./speed-control";
import { flightSpeed } from "./steering";

const rules = { shotRadius: 16, speedControl: 0, slowShare: 0.4, gearLow: 100, gearHigh: 300 };
const { off, gears, holdToSlow } = speedControls;

describe("the speed trials", () => {
  it("step the gears middle, high, low and round again", () => {
    const flown = [middleGear];
    for (let press = 0; press < 3; press++) flown.push(nextGear(flown[press]));
    expect(flown.map((gear) => fighterSpeed(gears, gear, false, rules))).toEqual([flightSpeed, 300, 100, flightSpeed]);
  });

  it("show the gear as one to three chevrons", () => {
    expect(gearNotice(middleGear)).toBe("SPEED >>");
    expect(gearNotice(nextGear(middleGear))).toBe("SPEED >>>");
    expect(gearNotice(nextGear(nextGear(middleGear)))).toBe("SPEED >");
  });

  it("slow the fighter only while slow is held, whatever gear was left on", () => {
    expect(fighterSpeed(holdToSlow, 0, true, rules)).toBeCloseTo(flightSpeed * 0.4);
    expect(fighterSpeed(holdToSlow, 0, false, rules)).toBe(flightSpeed);
  });

  it("ignore the slow button in gears", () => {
    expect(fighterSpeed(gears, middleGear, true, rules)).toBe(flightSpeed);
  });

  it("change nothing while off", () => {
    for (const gear of [0, 1, 2]) for (const held of [true, false]) expect(fighterSpeed(off, gear, held)).toBe(210);
  });
});
