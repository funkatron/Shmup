import { describe, expect, it } from "vitest";
import { fearPush, holdsFire, noWardenFear, stepWardenFear } from "./warden-fear";

const rules = { fearRadius: 110, holdFireRadius: 160, fearEase: 0.4 };
const warden = { x: 180, y: 170 };
const feared = { ...warden, strength: 1 };

describe("fear of the patrol Warden", () => {
  it("rises over the ease time while the Warden is present, and falls once it is gone", () => {
    let fear = stepWardenFear(noWardenFear, warden, 0.2, rules);
    expect(fear.strength).toBeCloseTo(0.5);
    fear = stepWardenFear(fear, warden, 1, rules);
    expect(fear.strength).toBe(1);
    fear = stepWardenFear(fear, undefined, 0.1, rules);
    expect(fear).toMatchObject({ x: 180, y: 170 });
    expect(fear.strength).toBeCloseTo(0.75);
    expect(stepWardenFear(fear, undefined, 1, rules).strength).toBe(0);
  });

  it("pushes an enemy inside the fear circle out to its edge, straight away from the Warden", () => {
    expect(fearPush({ x: 180, y: 230 }, feared, rules)).toEqual({ x: 180, y: 280 });
    const pushed = fearPush({ x: 150, y: 130 }, feared, rules);
    expect(Math.hypot(pushed.x - 180, pushed.y - 170)).toBeCloseTo(110);
  });

  it("leaves an enemy at or beyond the edge where it is, so the bend has no jump", () => {
    expect(fearPush({ x: 290, y: 170 }, feared, rules)).toEqual({ x: 290, y: 170 });
    const justInside = fearPush({ x: 289.9, y: 170 }, feared, rules);
    expect(justInside.x).toBeCloseTo(290);
  });

  it("pushes only as far as the fear has grown", () => {
    expect(fearPush({ x: 180, y: 230 }, { ...feared, strength: 0.5 }, rules).y).toBeCloseTo(255);
    expect(fearPush({ x: 180, y: 230 }, noWardenFear, rules)).toEqual({ x: 180, y: 230 });
  });

  it("pushes an enemy at the Warden's very centre downward", () => {
    expect(fearPush(warden, feared, rules)).toEqual({ x: 180, y: 280 });
  });

  it("holds fire only inside the hold-fire circle, and only while the Warden is feared", () => {
    expect(holdsFire({ x: 180, y: 329 }, feared, rules)).toBe(true);
    expect(holdsFire({ x: 180, y: 330 }, feared, rules)).toBe(false);
    expect(holdsFire({ x: 180, y: 200 }, noWardenFear, rules)).toBe(false);
  });
});
