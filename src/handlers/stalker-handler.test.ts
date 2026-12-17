import { describe, expect, it } from "vitest";
import { StalkerHandler, stalkerKillScore } from "./stalker-handler";
import { fakeSprite, recordingContext } from "./test-context";

function wave(hp: number, ready = true) {
  const handler = new StalkerHandler();
  const sprite = fakeSprite(90, 200);
  handler.stalkers = [{ sprite, hp, cooldown: 0, ready }];
  return { handler, sprite };
}

describe("stalker handler", () => {
  it("owns only its wave's sprites", () => {
    const { handler, sprite } = wave(4);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("ignores hits while the stalker is still approaching", () => {
    const { handler, sprite } = wave(4, false);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 10, context);
    expect(handler.stalkers[0].hp).toBe(4);
    expect(sprite.visible).toBe(true);
    expect(calls).toEqual([]);
  });

  it("flashes a ready stalker that survives a hit, without scoring", () => {
    const { handler, sprite } = wave(4);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 1, context);
    expect(handler.stalkers[0].hp).toBe(3);
    expect(calls).toEqual([["flashHull", sprite, "raider"]]);
  });

  it("downs a stalker at zero: hides it, scores, drops its locks and explodes where it was", () => {
    const { handler, sprite } = wave(1);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 3, context);
    expect(handler.stalkers[0].hp).toBe(0);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", stalkerKillScore],
      ["invalidateTarget", sprite],
      ["explode", 90, 200, "raider", "stalker"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = wave(4);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.stalkers[0].hp).toBe(4);
    expect(calls).toEqual([]);
  });
});
