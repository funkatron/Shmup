import { describe, expect, it } from "vitest";
import { patrolCondition, patrolRules } from "../patrol-warden";
import { PatrolHandler, patrolKillScore } from "./patrol-handler";
import { fakeSprite, recordingContext } from "./test-context";

function patrolWith(hp: number) {
  const handler = new PatrolHandler();
  handler.sprite = fakeSprite(180, 90);
  handler.hp = hp;
  return { handler, sprite: handler.sprite };
}

describe("patrol handler", () => {
  it("owns only the patrol's sprite", () => {
    const { handler, sprite } = patrolWith(patrolRules.hp);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("flashes the whole hull while strong and the cracked hull once cracked", () => {
    const { handler, sprite } = patrolWith(patrolRules.hp);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 1, context);
    expect(patrolCondition(handler.hp).cracked).toBe(false);
    while (!patrolCondition(handler.hp - 1).cracked) handler.hp--;
    handler.hit(sprite, 1, context);
    expect(patrolCondition(handler.hp).cracked).toBe(true);
    expect(calls).toEqual([
      ["flashHull", sprite, "warden"],
      ["flashHull", sprite, "warden-cracked"],
    ]);
  });

  it("downs the patrol at zero: counts a Warden, scores, hides it, drops its locks and explodes", () => {
    const { handler, sprite } = patrolWith(3);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 8, context);
    expect(handler.hp).toBe(0);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["countWarden"],
      ["addScore", patrolKillScore],
      ["invalidateTarget", sprite],
      ["explode", 180, 90, "raider", "patrol"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = patrolWith(10);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.hp).toBe(10);
    expect(calls).toEqual([]);
  });
});
