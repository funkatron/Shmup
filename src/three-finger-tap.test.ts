import { describe, expect, it } from "vitest";
import { bindThreeFingerTap } from "./three-finger-tap";

/** A touchstart with `fingers` touches down, as the browser reports it. */
const touch = (fingers: number) => Object.assign(new Event("touchstart"), { touches: { length: fingers } });

describe("bindThreeFingerTap", () => {
  it("fires when the third finger lands, not for one or two", () => {
    const page = new EventTarget();
    let taps = 0;
    bindThreeFingerTap(page, () => taps++, new AbortController().signal);
    page.dispatchEvent(touch(1));
    page.dispatchEvent(touch(2));
    expect(taps).toBe(0);
    page.dispatchEvent(touch(3));
    expect(taps).toBe(1);
  });

  it("does not fire again for a fourth finger", () => {
    const page = new EventTarget();
    let taps = 0;
    bindThreeFingerTap(page, () => taps++, new AbortController().signal);
    page.dispatchEvent(touch(3));
    page.dispatchEvent(touch(4));
    expect(taps).toBe(1);
  });

  it("stops listening once its signal aborts", () => {
    const page = new EventTarget();
    const listening = new AbortController();
    let taps = 0;
    bindThreeFingerTap(page, () => taps++, listening.signal);
    listening.abort();
    page.dispatchEvent(touch(3));
    expect(taps).toBe(0);
  });
});
