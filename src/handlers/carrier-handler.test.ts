import { describe, expect, it } from "vitest";
import { CarrierHandler, carrierKillScore } from "./carrier-handler";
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
