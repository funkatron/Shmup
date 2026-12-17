import { describe, expect, it } from "vitest";
import { StrikerHandler, strikerKillScore } from "./striker-handler";
import { fakeSprite, recordingContext } from "./test-context";

function squadron(hp: number) {
  const handler = new StrikerHandler();
  const sprite = fakeSprite(120, 80);
  handler.strikers = [{ sprite, hp, cooldown: 0 }];
  return { handler, sprite };
}

describe("striker handler", () => {
  it("owns only its squadron's sprites", () => {
    const { handler, sprite } = squadron(3);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("flashes a striker that survives a hit, without scoring", () => {
    const { handler, sprite } = squadron(3);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 2, context);
    expect(handler.strikers[0].hp).toBe(1);
    expect(sprite.visible).toBe(true);
    expect(calls).toEqual([["flashHull", sprite, "raider"]]);
  });

  it("downs a striker at zero: hides it, scores, drops its locks and explodes where it was", () => {
    const { handler, sprite } = squadron(2);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 5, context);
    expect(handler.strikers[0].hp).toBe(0);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", strikerKillScore],
      ["invalidateTarget", sprite],
      ["explode", 120, 80, "raider", "striker"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = squadron(3);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.strikers[0].hp).toBe(3);
    expect(calls).toEqual([]);
  });
});
