import { describe, expect, it } from "vitest";
import { cannonRules } from "./cannon-fire";
import {
  droneBox,
  droneGuardRadius,
  droneHitRadius,
  droneTraces,
  fighterBox,
  fighterHalfSpan,
  fighterPickupReach,
  fighterShotRadius,
  fighterTerrainRadius,
  fighterLimits,
  fighterNose,
  fighterTraces,
} from "./fighter-shape";
import { missileVolley } from "./missile-flight";
import { radarRules } from "./missile-radar";
import { pinRules } from "./test-rules";

pinRules();

const extent = (traces: number[][]) => {
  const xs = traces.flatMap((trace) => trace.filter((_, i) => i % 2 === 0));
  const ys = traces.flatMap((trace) => trace.filter((_, i) => i % 2 === 1));
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};

describe("fighter outline", () => {
  it("is twice the old fighter: about 52 px across, inside its texture", () => {
    const box = extent(fighterTraces);
    expect(box.right - box.left).toBeCloseTo(52, 6);
    expect(box.left).toBeGreaterThanOrEqual(1);
    expect(box.right).toBeLessThanOrEqual(fighterBox.w - 1);
    expect(box.top).toBeGreaterThanOrEqual(1);
    expect(box.bottom).toBeLessThanOrEqual(fighterBox.h - 1);
  });

  it("is mirrored left to right about the centre of its texture", () => {
    const box = extent(fighterTraces);
    expect(box.left + box.right).toBeCloseTo(fighterBox.w, 6);
  });

  it("puts the cannon and the radar at the tip of the nose", () => {
    expect(fighterBox.h / 2 - extent(fighterTraces).top).toBeCloseTo(fighterNose, 6);
    expect(cannonRules.noseOffset).toBe(fighterNose);
    expect(radarRules.noseOffset).toBe(fighterNose);
  });

  it("keeps every missile rail under a wing", () => {
    for (const { rail } of missileVolley(4)) expect(Math.abs(rail.x)).toBeLessThan(fighterHalfSpan);
  });
});

describe("fighter hit area and limits", () => {
  it("doubles the shot and terrain radii with the ship and keeps them inside the wings", () => {
    expect(fighterShotRadius).toBe(16);
    expect(fighterTerrainRadius).toBe(16);
    expect(fighterShotRadius).toBeLessThan(fighterHalfSpan);
    expect(fighterTerrainRadius).toBeLessThan(fighterHalfSpan);
  });

  it("reaches 8 px further for a pickup", () => {
    expect(fighterPickupReach).toBe(8);
  });

  it("keeps the nose, tail and wingtips on the playfield", () => {
    expect(fighterLimits(360, 480)).toEqual({ left: 26, right: 334, top: 28, bottom: 454 });
  });

  it("scales the drone hit areas, with a wider one for Defensive", () => {
    expect(droneHitRadius).toBe(10);
    expect(droneGuardRadius).toBeGreaterThan(droneHitRadius);
  });
});

describe("drone outline", () => {
  it("is about 15 px across, mirrored, inside its texture", () => {
    const box = extent(droneTraces);
    expect(box.right - box.left).toBeCloseTo(15.12, 2);
    expect(box.left + box.right).toBeCloseTo(droneBox.w, 6);
    expect(box.top).toBeGreaterThanOrEqual(1);
    expect(box.bottom).toBeLessThanOrEqual(droneBox.h - 1);
  });
});
