import { describe, expect, it } from "vitest";
import { raiderEntrySeconds, raiderPosition, raiderRules, raiderShotAngles } from "../raider";
import { RaiderHandler, raiderKillScore } from "./raider-handler";
import { patrolRules } from "../patrol-warden";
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
    handler.passBegins();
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

  it("sends one raider a pass: the second relaunch in a pass is hidden", () => {
    const { handler, sprite } = flying();
    const { context } = recordingContext();
    handler.passBegins();
    // It reports the one that sets out, which is what brings its wingman after it.
    expect(handler.step(lifetime, frame(), context)).toBe(true);
    expect(sprite.visible).toBe(true);
    expect(handler.step(0.1, frame(), context)).toBe(false);
    expect(handler.step(lifetime, frame(), context)).toBe(false);
    expect(sprite.visible).toBe(false);
  });

  it("sets out as a pass begins when none is flying, and lets one still flying finish first", () => {
    const { handler, sprite } = flying();
    const { context, calls } = recordingContext();
    sprite.setVisible(false);
    handler.passBegins();
    handler.step(0.1, frame(), context);
    expect(sprite.visible).toBe(true);
    const flown = () => calls.at(-1) as [string, unknown, { x: number; y: number }, boolean];
    expect(flown()[2].y).toBeCloseTo(raiderPosition(0.1 * speed, false).y);
    expect(flown()[3]).toBe(true);
    handler.passBegins();
    handler.step(1, frame(), context);
    expect(flown()[2].y).toBeCloseTo(raiderPosition(1.1 * speed, false).y);
    expect(flown()[3]).toBe(false);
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

  it("holds a fan near a feared Warden, and fires the next one once clear", () => {
    const { handler, sprite } = flying();
    const near = { x: sprite.x, y: sprite.y + 50, strength: 1 };
    const feared = recordingContext({ x: 180, y: 500 }, near);
    handler.step(raiderEntrySeconds, frame(), feared.context);
    handler.fire(raiderRules.firstShot, true, feared.context);
    expect(feared.calls.filter((c) => c[0] === "enemyShot" || c[0] === "playIncoming")).toEqual([]);
    const clear = recordingContext({ x: 180, y: 500 });
    handler.fire(raiderRules.interval, true, clear.context);
    expect(clear.calls.filter((c) => c[0] === "enemyShot")).toHaveLength(raiderShotAngles(0).length);
  });

  it("bends its pass away from a feared Warden", () => {
    const { handler } = flying();
    const flown = recordingContext();
    handler.step(1, frame(), flown.context);
    const path = flown.calls[0][2] as { x: number; y: number };
    const { handler: other } = flying();
    const feared = recordingContext(undefined, { x: path.x, y: path.y - 40, strength: 1 });
    other.step(1, frame(), feared.context);
    const bent = feared.calls[0][2] as { x: number; y: number };
    expect(bent.x).toBeCloseTo(path.x);
    expect(bent.y).toBeCloseTo(path.y - 40 + patrolRules.fearRadius);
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
    handler.passBegins();
    handler.step(lifetime + 3, frame(true, true), context);
    handler.hp = 1;
    handler.reset();
    calls.length = 0;
    handler.step(0, frame(), context);
    expect(handler.hp).toBe(raiderRules.hp);
    expect(calls).toEqual([["moveEnemy", sprite, raiderPosition(0, false), false, contact]]);
  });
});
