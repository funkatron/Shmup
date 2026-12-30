import { describe, expect, it } from "vitest";
import { aimedVelocity, firesMissile, GuardPreview, Stand, type Incoming } from "./guard-preview";
import { pinRules } from "../../src/test-rules";

pinRules();

const frame = 1 / 60;
/** Flies `seconds` of the preview with `count` Defensive drones under `incoming` fire, and returns the tally. */
function fly(count: number, incoming: Incoming, seconds = 8) {
  const preview = new GuardPreview({ x: 180, y: 420 });
  for (let t = 0; t < seconds; t += frame) preview.step(frame, "Defensive", count, incoming);
  return { ...preview.tally };
}

describe("aimedVelocity", () => {
  it("points at the target at the given speed", () => {
    const { vx, vy } = aimedVelocity({ x: 0, y: 0 }, { x: 30, y: 40 }, 350);
    expect(vx).toBeCloseTo(210);
    expect(vy).toBeCloseTo(280);
  });

  it("does not divide by zero when already on the target", () => {
    const { vx, vy } = aimedVelocity({ x: 5, y: 5 }, { x: 5, y: 5 }, 350);
    expect(Number.isFinite(vx) && Number.isFinite(vy)).toBe(true);
  });
});

describe("firesMissile", () => {
  it("fires only shots, only missiles, or alternates for both", () => {
    expect([0, 1, 2].map((n) => firesMissile("shots", n))).toEqual([false, false, false]);
    expect([0, 1, 2].map((n) => firesMissile("missiles", n))).toEqual([true, true, true]);
    expect([0, 1, 2].map((n) => firesMissile("both", n))).toEqual([false, true, false]);
  });
});

describe("GuardPreview", () => {
  it("fires nothing when nothing is incoming", () => {
    expect(fly(4, "none")).toEqual({ stopped: 0, caught: 0, hits: 0, lost: 0 });
  });

  it.each(["shots", "missiles"] as const)("lets every %s reach the fighter without drones", (incoming) => {
    const { hits, stopped, caught } = fly(0, incoming);
    expect(hits).toBeGreaterThan(10);
    expect(stopped + caught).toBe(0);
  });

  it.each(["shots", "missiles", "both"] as const)("stops %s with four Defensive drones", (incoming) => {
    const bare = fly(0, incoming);
    const guarded = fly(4, incoming);
    expect(guarded.stopped).toBeGreaterThan(0);
    expect(guarded.hits).toBeLessThan(bare.hits / 2);
  });

  it("replaces a lost drone, so the wing keeps its count", () => {
    const preview = new GuardPreview({ x: 180, y: 420 });
    for (let t = 0; t < 8; t += frame) preview.step(frame, "Defensive", 2, "both");
    expect(preview.wing.drones).toHaveLength(2);
  });

  it("leaves the target unharmed: Defensive beams hit only enemy fire", () => {
    const preview = new GuardPreview({ x: 180, y: 420 });
    let damage = 0;
    const hull = { sprite: new Stand(180, 300), halfWidth: 40, halfHeight: 20, strike: (d: number) => (damage += d) };
    for (let t = 0; t < 4; t += frame) preview.step(frame, "Defensive", 4, "shots", hull);
    expect(preview.tally.stopped).toBeGreaterThan(0);
    expect(damage).toBe(0);
  });

  it("starts again from nothing on reset", () => {
    const preview = new GuardPreview({ x: 180, y: 420 });
    for (let t = 0; t < 3; t += frame) preview.step(frame, "Defensive", 4, "both");
    preview.reset();
    expect(preview.tally).toEqual({ stopped: 0, caught: 0, hits: 0, lost: 0 });
    expect(preview.rounds).toHaveLength(0);
    expect(preview.wing.drones).toHaveLength(0);
  });
});
