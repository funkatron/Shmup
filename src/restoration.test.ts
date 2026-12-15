import { describe, expect, it } from "vitest";
import { controlsVisible, inPlayfield, pickupRadius } from "./restoration";

describe("restored flight rules", () => {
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
