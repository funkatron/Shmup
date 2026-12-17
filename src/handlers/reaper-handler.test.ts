import { describe, expect, it } from "vitest";
import { reaperCrackedShare, reaperRules } from "../reaper";
import { ReaperHandler, reaperKillScore } from "./reaper-handler";
import { fakeSprite, recordingContext } from "./test-context";

function reaperWith(hp: number) {
  const handler = new ReaperHandler();
  const sprite = fakeSprite(180, 120);
  handler.reapers = [
    {
      sprite,
      arrives: 0,
      lane: 0,
      firstCooldown: 0,
      spawned: true,
      hp,
      bladeHit: false,
      age: 0,
      phase: 0,
      attack: 0,
      attackAge: 0,
      volley: 0,
      cooldown: 0,
      aim: 0,
    },
  ];
  return { handler, sprite };
}

describe("reaper handler", () => {
  const cracked = reaperRules.hp * reaperCrackedShare;

  it("owns only its Reapers' sprites", () => {
    const { handler, sprite } = reaperWith(reaperRules.hp);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("flashes the whole hull while above the cracked share", () => {
    const { handler, sprite } = reaperWith(reaperRules.hp);
    const { context, calls } = recordingContext();
    handler.hit(sprite, reaperRules.hp - cracked - 1, context);
    expect(handler.reapers[0].hp).toBe(cracked + 1);
    expect(calls).toEqual([["flashHull", sprite, "warden"]]);
  });

  it("flashes the cracked hull at the cracked share and below", () => {
    const { handler, sprite } = reaperWith(cracked + 1);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 1, context);
    expect(handler.reapers[0].hp).toBe(cracked);
    expect(calls).toEqual([["flashHull", sprite, "warden-cracked"]]);
  });

  it("downs a Reaper at zero: hides it, scores, drops its locks and explodes as a Reaper", () => {
    const { handler, sprite } = reaperWith(2);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 9, context);
    expect(handler.reapers[0].hp).toBe(0);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", reaperKillScore],
      ["invalidateTarget", sprite],
      ["explode", 180, 120, "carrier", "reaper"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = reaperWith(10);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.reapers[0].hp).toBe(10);
    expect(calls).toEqual([]);
  });
});
