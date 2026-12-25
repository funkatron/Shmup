import { describe, expect, it } from "vitest";
import { flyAgainHref, flyAgainPressed } from "./fly-again";

describe("flyAgainHref", () => {
  it("leads back to the game's own page", () => {
    expect(flyAgainHref("")).toBe("./");
  });

  it("keeps the playtest settings the flight was opened with", () => {
    expect(flyAgainHref("?loadout=max&encounter=yard")).toBe("./?loadout=max&encounter=yard");
  });
});

describe("flyAgainPressed", () => {
  it("takes a fresh press once the debrief has been typed out", () => {
    expect(flyAgainPressed({ held: true, wasHeld: false, debriefRead: true })).toBe(true);
  });

  it("ignores a button still held from the fight", () => {
    expect(flyAgainPressed({ held: true, wasHeld: true, debriefRead: true })).toBe(false);
  });

  it("waits for the debrief to finish typing", () => {
    expect(flyAgainPressed({ held: true, wasHeld: false, debriefRead: false })).toBe(false);
  });

  it("does nothing with the button up", () => {
    expect(flyAgainPressed({ held: false, wasHeld: true, debriefRead: true })).toBe(false);
  });
});
