import { describe, expect, it } from "vitest";
import { ScoutHandler, scoutKillScore } from "./scout-handler";
import { fakeSprite, recordingContext } from "./test-context";

function flight() {
  const handler = new ScoutHandler();
  const sprite = fakeSprite(40, 150);
  handler.scouts = [{ set: "full", entry: 0, fromRight: false, leader: true, altitude: 150, sprite, down: false }];
  return { handler, sprite };
}

describe("scout handler", () => {
  it("owns only its flights' sprites", () => {
    const { handler, sprite } = flight();
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("downs a scout with any hit: marks it down, hides it, scores and explodes where it was", () => {
    const { handler, sprite } = flight();
    const { context, calls } = recordingContext();
    handler.hit(sprite, 0.25, context);
    expect(handler.scouts[0].down).toBe(true);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", scoutKillScore],
      ["invalidateTarget", sprite],
      ["explode", 40, 150, "scout"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = flight();
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.scouts[0].down).toBe(false);
    expect(calls).toEqual([]);
  });
});
