import { describe, expect, it } from "vitest";
import { droneRules } from "../drone-fire";
import { recordingInk } from "../handlers/test-context";
import { dashSegments, drawGuardMarks, guardMarks } from "./guard-marks";

describe("Defensive guard marks", () => {
  it("dashes a line from end to end, cutting the last dash short", () => {
    const dashes = dashSegments({ x: 0, y: 0 }, { x: 10, y: 0 }, 4, 3);
    expect(dashes.map(([a, b]) => [a.x, b.x])).toEqual([
      [0, 4],
      [7, 10],
    ]);
  });

  it("draws no dashes for a line of no length", () => {
    expect(dashSegments({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual([]);
  });

  it("rings the fighter at the guard radius and dashes a red line to each visible locked shot", () => {
    const calls: unknown[][] = [];
    const ship = { x: 180, y: 400 };
    const drone = { x: 180, y: 360 };
    const locks = new Map([
      [drone, { x: 180, y: 330, visible: true }],
      [
        { x: 200, y: 360 },
        { x: 0, y: 0, visible: false },
      ],
    ]);
    drawGuardMarks(recordingInk(calls), ship, locks);
    expect(calls).toContainEqual(["ink.strokeCircle", 180, 400, droneRules.guardRadius]);
    expect(calls).toContainEqual(["ink.lineStyle", 1, guardMarks.lineColor, guardMarks.lineAlpha]);
    const dashes = calls.filter(([name]) => name === "ink.lineBetween");
    expect(dashes).toHaveLength(dashSegments(drone, locks.get(drone)!).length);
    expect(dashes[0].slice(1, 3)).toEqual([180, 360]);
  });
});
