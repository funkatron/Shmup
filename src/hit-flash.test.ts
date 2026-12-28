import { describe, expect, it } from "vitest";
import { HitFlashes, lift } from "./hit-flash";

const step = 1 / 60;

describe("HitFlashes", () => {
  it("lights an enemy for a moment and then puts it back once", () => {
    const flashes = new HitFlashes<string>();
    const ended: string[] = [];
    expect(flashes.hit("warden")).toBe(true);
    for (let i = 0; i < 30; i++) flashes.step(step, (actor) => ended.push(actor));
    expect(flashes.lit("warden")).toBe(false);
    expect(ended).toEqual(["warden"]);
  });

  it("pulses under constant fire: mostly unlit, with every flash separate", () => {
    const flashes = new HitFlashes<string>();
    let litFrames = 0,
      starts = 0,
      wasLit = false;
    for (let frame = 0; frame < 600; frame++) {
      flashes.hit("warden");
      const lit = flashes.lit("warden");
      if (lit) litFrames++;
      if (lit && !wasLit) starts++;
      wasLit = lit;
      flashes.step(step, () => {});
    }
    expect(litFrames / 600).toBeLessThan(0.4);
    expect(starts).toBeGreaterThan(40);
  });

  it("starts afresh for an enemy that was cleared", () => {
    const flashes = new HitFlashes<string>();
    flashes.hit("scout");
    flashes.step(0.1, () => {});
    expect(flashes.hit("scout")).toBe(false);
    flashes.clear("scout");
    expect(flashes.hit("scout")).toBe(true);
  });
});

describe("lift", () => {
  it("moves a colour toward white by the share given", () => {
    expect(lift(0x204060, 0)).toBe(0x204060);
    expect(lift(0x000000, 0.5)).toBe(0x808080);
    expect(lift(0xff0000, 1)).toBe(0xffffff);
  });
});
