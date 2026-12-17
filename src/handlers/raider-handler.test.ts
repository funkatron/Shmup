import { describe, expect, it } from "vitest";
import { RaiderHandler, raiderKillScore } from "./raider-handler";
import { fakeSprite, recordingContext } from "./test-context";

function raiderWith(hp: number) {
  const handler = new RaiderHandler();
  handler.sprite = fakeSprite(180, 90);
  handler.hp = hp;
  return { handler, sprite: handler.sprite };
}

describe("raider handler", () => {
  it("owns only the raider's sprite", () => {
    const { handler, sprite } = raiderWith(10);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("flashes while it holds", () => {
    const { handler, sprite } = raiderWith(10);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 3, context);
    expect(handler.hp).toBe(7);
    expect(sprite.visible).toBe(true);
    expect(calls).toEqual([["flashHull", sprite, "raider"]]);
  });

  it("downs it at zero, never going below zero", () => {
    const { handler, sprite } = raiderWith(2);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 5, context);
    expect(handler.hp).toBe(0);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", raiderKillScore],
      ["invalidateTarget", sprite],
      ["explode", 180, 90, "raider"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = raiderWith(10);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.hp).toBe(10);
    expect(calls).toEqual([]);
  });
});
