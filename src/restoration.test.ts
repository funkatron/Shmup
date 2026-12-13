import { describe, expect, it } from "vitest";
import { controlsVisible, crosshairIntersects, inPlayfield, pickupRadius } from "./restoration";

describe("restored flight rules", () => {
  it("acquires at 160 pixels ahead and respects the reticle extent", () => {
    const ship = { x: 180, y: 400 };
    expect(crosshairIntersects(ship, { x: 180, y: 240 }, 10, 10)).toBe(true);
    expect(crosshairIntersects(ship, { x: 195, y: 255 }, 10, 10)).toBe(true);
    expect(crosshairIntersects(ship, { x: 196, y: 240 }, 10, 10)).toBe(false);
    expect(crosshairIntersects({ x: 180, y: 100 }, { x: 180, y: 0 }, 100, 100)).toBe(false);
  });
  it("disallows hidden, inactive and departed targets", () => {
    const actor = { active: true, visible: true, x: 180, y: 240 };
    expect(inPlayfield(actor)).toBe(true);
    expect(inPlayfield({ ...actor, visible: false })).toBe(false);
    expect(inPlayfield({ ...actor, active: false })).toBe(false);
    expect(inPlayfield({ ...actor, x: 361 })).toBe(false);
  });
  it("automatically hides controls with a pad and permits manual override", () => {
    expect(controlsVisible(true)).toBe(false);
    expect(controlsVisible(false)).toBe(true);
    expect(controlsVisible(true, true)).toBe(true);
    expect(controlsVisible(false, false)).toBe(false);
  });
  it("uses the maximum pulsing pickup outline radius", () => {
    expect(pickupRadius).toBe(15 + 3 + 4);
  });
});
