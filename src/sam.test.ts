import { describe, expect, it } from "vitest";
import { newSam, samRack, samRules, stepSam } from "./sam";

const frame = 1 / 60;
/** Runs a new vehicle, listing when each missile leaves and the phases it goes through. */
function run(seconds: number, y = 100, truce: (time: number) => boolean = () => false) {
  const sam = newSam();
  const launches: number[] = [];
  const phases = [sam.phase as string];
  for (let i = 1; i <= Math.round(seconds / frame); i++) {
    if (stepSam(sam, frame, y, truce(i * frame))) launches.push(i * frame);
    if (sam.phase !== phases.at(-1)) phases.push(sam.phase);
  }
  return { sam, launches, phases };
}
const cycle = samRules.raise + samRules.missiles * samRules.gap + samRules.lower;

describe("a SAM vehicle", () => {
  it("drives, stops, raises, launches its salvo, lowers and drives on", () => {
    const { launches, phases } = run(samRules.firstDrive + cycle + 0.3);
    expect(phases).toEqual(["drive", "raise", "launch", "lower", "drive"]);
    expect(launches).toHaveLength(samRules.missiles);
    expect(launches[0]).toBeCloseTo(samRules.firstDrive + samRules.raise, 0);
    expect(launches[1] - launches[0]).toBeCloseTo(samRules.gap, 1);
  });

  it("fires again after its next drive", () => {
    expect(run(samRules.firstDrive + 2 * cycle + samRules.drive).launches).toHaveLength(2 * samRules.missiles);
  });

  it("does not stop in a truce, nor too near the top or the foot of the screen", () => {
    expect(run(6, 100, () => true).phases).toEqual(["drive"]);
    expect(run(6, samRules.highest - 1).phases).toEqual(["drive"]);
    expect(run(6, samRules.lowest + 1).phases).toEqual(["drive"]);
    expect(run(6, 100, (time) => time < 4).phases[1]).toBe("raise");
  });

  it("raises its rack before it fires and has it up while it does", () => {
    expect(samRack(newSam())).toBe(0);
    expect(samRack({ phase: "raise", left: samRules.raise / 2, spent: 0 })).toBeCloseTo(0.5);
    expect(samRack({ phase: "launch", left: 0.1, spent: 1 })).toBe(1);
    expect(samRack({ phase: "lower", left: 0, spent: 2 })).toBe(0);
  });
});
