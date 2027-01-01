import { describe, expect, it } from "vitest";
import { expectApart, expectDrawable } from "./line-art.test-help";
import { PauseButton, pausedNotice, pausedTexts, shouldAutoPause } from "./pause";

describe("the word PAUSED", () => {
  it("shows for 2.5 s and has faded out by 3 s", () => {
    expect(pausedNotice(0)).toBe(1);
    expect(pausedNotice(2.5)).toBe(1);
    expect(pausedNotice(2.75)).toBeCloseTo(0.5);
    expect(pausedNotice(3)).toBe(0);
    expect(pausedNotice(60)).toBe(0);
  });

  it("fits, with the way to the menu for what is in hand", () => {
    for (const hand of ["pad", "keys", "touch"] as const) {
      const texts = pausedTexts(1, hand, "V10.20.30 - ABCDEF0 - 2027-12-31");
      expectDrawable(texts);
      expectApart(texts);
      expect(texts[0].text).toBe("PAUSED");
    }
    expect(pausedTexts(1, "pad", "").map(({ text }) => text)).toContain("HOLD START FOR MENU");
  });
});

describe("the pause button", () => {
  it("pauses as it goes down, and leaves the flight paused when let go", () => {
    const button = new PauseButton();
    expect(button.press("start", false)).toBe(true);
    expect(button.step(0.5)).toBe(false);
    expect(button.release("start")).toBe(false);
  });

  it("resumes a paused flight when let go, so that it can be held for the menu instead", () => {
    const button = new PauseButton();
    expect(button.press("start", true)).toBe(false);
    expect(button.step(0.5)).toBe(false);
    expect(button.release("start")).toBe(true);
  });

  it.each([false, true])("opens the menu once after 2 s held, when paused before is %s", (paused) => {
    const button = new PauseButton();
    button.press("start", paused);
    expect(button.step(1.9)).toBe(false);
    expect(button.step(0.1)).toBe(true);
    expect(button.step(1)).toBe(false);
    // The menu is up; letting go of the button that opened it does nothing more.
    expect(button.release("start")).toBe(false);
  });

  it("does not add up two presses", () => {
    const button = new PauseButton();
    button.press("start", false);
    button.step(1);
    button.release("start");
    button.press("start", true);
    expect(button.step(1.5)).toBe(false);
  });

  it("answers only to what pressed it, until that lets go", () => {
    const button = new PauseButton();
    button.press("start", true);
    // Another finger lifts from the deck, and then the deck's own button is tapped.
    expect(button.release("finger")).toBe(false);
    expect(button.press("finger", true)).toBe(false);
    expect(button.release("finger")).toBe(false);
    button.cancel("finger");
    expect(button.step(1)).toBe(false);
    expect(button.release("start")).toBe(true);
  });

  it("does nothing when let go without having been pressed, or after the press was called off", () => {
    const button = new PauseButton();
    expect(button.release("start")).toBe(false);
    button.press("start", true);
    button.cancel();
    expect(button.step(5)).toBe(false);
    expect(button.release("start")).toBe(false);
  });
});

describe("pausing by itself", () => {
  const live = { paused: false, over: false, demo: false };
  it("happens to a live flight when the page is hidden or the controller goes", () => {
    expect(shouldAutoPause(live)).toBe(true);
  });
  it("leaves a paused flight, the tally and the demo alone", () => {
    for (const state of [{ paused: true }, { over: true }, { demo: true }])
      expect(shouldAutoPause({ ...live, ...state })).toBe(false);
  });
});
