import { describe, expect, it } from "vitest";
import { FrigateHandler, frigateKillScore } from "./frigate-handler";
import { fakeSprite, recordingContext } from "./test-context";

function frigateWith(hp: number, encounter: boolean, ignition = 0) {
  const handler = new FrigateHandler();
  handler.sprite = fakeSprite(200, 140);
  Object.assign(handler, { hp, encounter, ignition });
  return { handler, sprite: handler.sprite };
}

describe("frigate handler", () => {
  it("owns only the frigate's sprite", () => {
    const { handler, sprite } = frigateWith(10, true);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("flashes during its encounter while it holds, leaving an igniting salvo alone", () => {
    const { handler, sprite } = frigateWith(10, true, 0.4);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 3, context);
    expect(handler.hp).toBe(7);
    expect(handler.ignition).toBe(0.4);
    expect(calls).toEqual([["flashHull", sprite, "frigate"]]);
  });

  it("downs it at zero during its encounter, cancelling an igniting salvo", () => {
    const { handler, sprite } = frigateWith(2, true, 0.4);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 5, context);
    expect(handler.hp).toBe(0);
    expect(handler.ignition).toBe(0);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", frigateKillScore],
      ["invalidateTarget", sprite],
      ["explode", 200, 140, "raider", "frigate"],
    ]);
  });

  it("downs it with any hit outside its encounter, without touching its hit points", () => {
    const { handler, sprite } = frigateWith(10, false);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 1, context);
    expect(handler.hp).toBe(10);
    expect(sprite.visible).toBe(false);
    expect(calls[0]).toEqual(["addScore", frigateKillScore]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = frigateWith(10, true);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.hp).toBe(10);
    expect(calls).toEqual([]);
  });
});
