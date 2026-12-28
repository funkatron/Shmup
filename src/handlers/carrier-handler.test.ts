import { describe, expect, it } from "vitest";
import { carrierRules, carrierX } from "../carrier";
import { playfieldWidth } from "../resolution";
import { CarrierHandler, carrierKillScore } from "./carrier-handler";
import { patrolRules } from "../patrol-warden";
import { fakeSprite, recordingContext } from "./test-context";

function carrierWith(hp: number) {
  const handler = new CarrierHandler();
  handler.sprite = fakeSprite(240, 60);
  handler.hp = hp;
  return { handler, sprite: handler.sprite };
}

describe("carrier handler", () => {
  it("owns only the carrier's sprite", () => {
    const { handler, sprite } = carrierWith(10);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("flashes while it holds, dropping nothing", () => {
    const { handler, sprite } = carrierWith(10);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 3, context);
    expect(handler.hp).toBe(7);
    expect(sprite.visible).toBe(true);
    expect(calls).toEqual([["flashHull", sprite, "carrier"]]);
  });

  it("downs it at zero and drops a chip where it fell", () => {
    const { handler, sprite } = carrierWith(2);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 5, context);
    expect(handler.hp).toBe(0);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", carrierKillScore],
      ["invalidateTarget", sprite],
      ["explode", 240, 60, "carrier"],
      ["dropChip", 240, 60],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = carrierWith(10);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.hp).toBe(10);
    expect(calls).toEqual([]);
  });
});

describe("carrier frame step", () => {
  const speed = 1;
  const width = 120;
  const contact = (() => undefined) as never;
  const frame = (waveTime: number, overrides = {}) => ({
    newWave: false,
    waveTime,
    roster: true,
    mirrored: false,
    contact,
    ...overrides,
  });

  function flying() {
    const handler = new CarrierHandler(speed, width);
    handler.sprite = fakeSprite(240, carrierRules.height);
    handler.reset();
    return { handler, sprite: handler.sprite };
  }

  it("crosses higher by its lift, so a second carrier clears the first", () => {
    const handler = new CarrierHandler(speed, width, 70);
    handler.sprite = fakeSprite(240, carrierRules.height);
    const { context, calls } = recordingContext();
    handler.step(frame(2, { mirrored: true }), context);
    expect(calls[0][2]).toEqual({ x: 360 - carrierX(2 * speed, width), y: carrierRules.height - 70 });
  });

  it("crosses on the wave clock along its crossing line", () => {
    const { handler, sprite } = flying();
    const { context, calls } = recordingContext();
    handler.step(frame(2), context);
    expect(calls).toEqual([
      ["moveEnemy", sprite, { x: carrierX(2 * speed, width), y: carrierRules.height }, false, contact],
    ]);
  });

  it("bends away from a feared Warden and returns to its line once clear", () => {
    const { handler } = flying();
    const near = { x: carrierX(2 * speed, width), y: carrierRules.height - 50, strength: 1 };
    const feared = recordingContext(undefined, near);
    handler.step(frame(2), feared.context);
    expect((feared.calls[0][2] as { y: number }).y).toBeCloseTo(near.y + patrolRules.fearRadius);
    const clear = recordingContext();
    handler.step(frame(2), clear.context);
    expect((clear.calls[0][2] as { y: number }).y).toBe(carrierRules.height);
  });

  it("crosses from the other side on a mirrored wave", () => {
    const { handler } = flying();
    const { context, calls } = recordingContext();
    handler.step(frame(2, { mirrored: true }), context);
    expect((calls[0][2] as { x: number }).x).toBeCloseTo(playfieldWidth - carrierX(2 * speed, width));
  });

  it("starts a new wave fresh, unflashed and entering", () => {
    const { handler, sprite } = flying();
    handler.hp = 1;
    sprite.setVisible(false);
    const { context, calls } = recordingContext();
    handler.step(frame(0, { newWave: true }), context);
    expect(handler.hp).toBe(carrierRules.hp);
    expect(sprite.texture).toBe("carrier");
    expect(sprite.visible).toBe(true);
    expect(calls).toEqual([
      ["invalidateTarget", sprite],
      ["clearFlash", sprite],
      ["moveEnemy", sprite, { x: carrierX(0, width), y: carrierRules.height }, true, contact],
    ]);
  });

  it("starts a new wave hidden when the roster leaves the carrier out", () => {
    const { handler, sprite } = flying();
    const { context } = recordingContext();
    handler.step(frame(0, { newWave: true, roster: false }), context);
    expect(sprite.visible).toBe(false);
  });

  it("starts a flight at full strength", () => {
    const { handler } = flying();
    handler.hp = 2;
    handler.reset();
    expect(handler.hp).toBe(carrierRules.hp);
  });
});
