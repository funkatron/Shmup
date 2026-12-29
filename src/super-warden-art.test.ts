import { describe, expect, it } from "vitest";
import { recordingInk } from "./handlers/test-context";
import {
  doorPoint,
  drawSuperWardenParts,
  podsOpen,
  turnTurret,
  turretRest,
  turretRules,
  type SuperWardenPose,
} from "./super-warden-art";

describe("turnTurret", () => {
  it("turns no faster than it can, and stops on its target", () => {
    expect(turnTurret(1, 3, 0.1)).toBeCloseTo(1 + turretRules.turnRate * 0.1);
    expect(turnTurret(1, 1.1, 1)).toBeCloseTo(1.1);
  });

  it("goes the shorter way round", () => {
    expect(turnTurret(3, -3, 0.01)).toBeGreaterThan(3);
  });
});

describe("the nose doors", () => {
  it("meet in the middle when shut and swing clear of the cannon when open", () => {
    const tip = { x: 0, y: 79 };
    expect(doorPoint(tip, 0)).toEqual({ x: expect.closeTo(0), y: expect.closeTo(79) });
    expect(doorPoint(tip, 1).x).toBeGreaterThan(30);
  });
});

describe("the missile pods", () => {
  it("are shut between curtains, open in good time for one, and close after it", () => {
    expect(podsOpen(0, Infinity)).toBe(0);
    expect(podsOpen(0.5, Infinity)).toBe(1);
    expect(podsOpen(0, 0)).toBe(1);
    expect(podsOpen(0, 2)).toBe(0);
  });
});

describe("drawSuperWardenParts", () => {
  const pose: SuperWardenPose = {
    turrets: Array.from({ length: 6 }, () => turretRest),
    warning: 0,
    sinceFired: Infinity,
    podWarning: 0,
    sinceLaunched: Infinity,
    nose: 0,
    firing: false,
    time: 0,
    hit: false,
  };
  const colors = (over: Partial<SuperWardenPose>) => {
    const calls: unknown[][] = [];
    drawSuperWardenParts(recordingInk(calls), { x: 180, y: 140 }, 1, { ...pose, ...over });
    return calls.filter(([name]) => name === "ink.fillStyle" || name === "ink.lineStyle");
  };

  it("shows the cannon's glow only while the nose is open", () => {
    expect(colors({ nose: 1 }).length).toBeGreaterThan(colors({}).length);
  });

  it("shows the pods' tubes only while their doors are open", () => {
    const glows = (over: Partial<SuperWardenPose>) => colors(over).some(([, color]) => color === 0xffb24a);
    expect(glows({})).toBe(false);
    expect(glows({ podWarning: 1 })).toBe(true);
  });

  it("lights every part up with the hull when it is hit", () => {
    const used = (hit: boolean) =>
      new Set(colors({ hit }).map((call) => (call[0] === "ink.fillStyle" ? call[1] : call[2])));
    const lit = used(true);
    for (const color of used(false)) expect(lit.has(color)).toBe(false);
  });
});
