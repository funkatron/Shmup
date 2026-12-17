import { describe, expect, it } from "vitest";
import { raiderEntrySeconds, raiderPosition, raiderRules, raiderShotAngles } from "../raider";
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

describe("raider frame step", () => {
  const speed = 1;
  const lifetime = raiderRules.duration / speed;
  const contact = (() => undefined) as never;
  const frame = (roster = true, mirrored = false) => ({ roster, mirrored, contact });

  function flying() {
    const handler = new RaiderHandler(speed);
    handler.sprite = fakeSprite(180, 90);
    handler.reset();
    return { handler, sprite: handler.sprite };
  }

  it("flies its pass on the route clock without relaunching", () => {
    const { handler, sprite } = flying();
    const { context, calls } = recordingContext();
    handler.step(1, frame(), context);
    expect(calls).toEqual([["moveEnemy", sprite, raiderPosition(1 * speed, false), false, contact]]);
  });

  it("relaunches fresh and unflashed on the wave's side when its pass ends", () => {
    const { handler, sprite } = flying();
    handler.hp = 1;
    const { context, calls } = recordingContext();
    handler.step(lifetime + 0.5, frame(true, true), context);
    expect(handler.hp).toBe(raiderRules.hp);
    expect(sprite.texture).toBe("raider");
    expect(calls).toEqual([
      ["invalidateTarget", sprite],
      ["clearFlash", sprite],
      ["moveEnemy", sprite, raiderPosition(0.5 * speed, true), true, contact],
    ]);
  });

  it("relaunches hidden when the roster leaves the raider out", () => {
    const { handler, sprite } = flying();
    const { context } = recordingContext();
    handler.step(lifetime, frame(false), context);
    expect(sprite.visible).toBe(false);
  });

  it("holds fire through its entry, then fires a fan at the fighter with one sound", () => {
    const { handler, sprite } = flying();
    const { context, calls } = recordingContext({ x: 180, y: 500 });
    handler.step(raiderEntrySeconds / 2, frame(), context);
    handler.fire(raiderRules.firstShot, true, context);
    expect(calls.filter((c) => c[0] === "enemyShot")).toEqual([]);
    handler.step(raiderEntrySeconds, frame(), context);
    calls.length = 0;
    handler.fire(0, true, context);
    const shots = raiderShotAngles(Math.PI / 2);
    expect(calls.map((c) => c[0])).toEqual(["playIncoming", ...shots.map(() => "enemyShot")]);
    const [, x, y, vx, vy] = calls[1] as number[];
    expect([x, y]).toEqual([sprite.x, sprite.y]);
    expect(vx).toBeCloseTo(0);
    expect(vy).toBeCloseTo(raiderRules.shotSpeed);
  });

  it("waits its interval between fans", () => {
    const { handler } = flying();
    const { context, calls } = recordingContext({ x: 180, y: 500 });
    handler.step(raiderEntrySeconds, frame(), context);
    handler.fire(raiderRules.firstShot, true, context);
    calls.length = 0;
    handler.fire(raiderRules.interval / 2, true, context);
    expect(calls).toEqual([]);
    handler.fire(raiderRules.interval / 2, true, context);
    expect(calls.some((c) => c[0] === "enemyShot")).toBe(true);
  });

  it("holds fire while hidden or once the route has stood down", () => {
    const { handler, sprite } = flying();
    const { context, calls } = recordingContext({ x: 180, y: 500 });
    handler.step(raiderEntrySeconds, frame(), context);
    calls.length = 0;
    handler.fire(raiderRules.firstShot, false, context);
    sprite.setVisible(false);
    handler.fire(raiderRules.interval, true, context);
    expect(calls).toEqual([]);
  });

  it("starts a flight at the beginning of a pass, at full strength", () => {
    const { handler, sprite } = flying();
    const { context, calls } = recordingContext();
    handler.step(lifetime + 3, frame(true, true), context);
    handler.hp = 1;
    handler.reset();
    calls.length = 0;
    handler.step(0, frame(), context);
    expect(handler.hp).toBe(raiderRules.hp);
    expect(calls).toEqual([["moveEnemy", sprite, raiderPosition(0, false), false, contact]]);
  });
});
