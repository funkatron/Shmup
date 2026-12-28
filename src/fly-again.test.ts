import { describe, expect, it } from "vitest";
import { flyAgainHref, flyAgainPressed, moveChoice } from "./fly-again";

describe("flyAgainHref", () => {
  it("leads back to the game's own page", () => {
    expect(flyAgainHref("")).toBe("./");
  });

  it("keeps the playtest settings the flight was opened with", () => {
    expect(flyAgainHref("?loadout=max&encounter=yard")).toBe("./?loadout=max&encounter=yard");
  });
});

describe("moveChoice", () => {
  it("moves one choice at a time and stops at the ends", () => {
    expect(moveChoice(0, 1, 2)).toBe(1);
    expect(moveChoice(1, 1, 2)).toBe(1);
    expect(moveChoice(1, -1, 2)).toBe(0);
    expect(moveChoice(0, -1, 2)).toBe(0);
    expect(moveChoice(0, 1, 1)).toBe(0);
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
