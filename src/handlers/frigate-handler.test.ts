import { describe, expect, it } from "vitest";
import { frigatePosition, frigateRules, frigateSalvoAngles } from "../frigate";
import { FrigateHandler, frigateKillScore } from "./frigate-handler";
import { fakeSprite, recordingContext } from "./test-context";
import { pinRules } from "../test-rules";

pinRules();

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
    // Its encounter is over, so the next frigate called for can come.
    expect(handler.encounter).toBe(false);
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

describe("frigate frame step", () => {
  const speed = 1;
  const lifetime = frigateRules.duration / speed;
  const contact = (() => undefined) as never;
  const frame = (arrives: boolean, mirrored = false) => ({ arrives, mirrored, contact });

  function waiting() {
    const handler = new FrigateHandler(speed);
    handler.sprite = fakeSprite(200, 140);
    handler.reset();
    return { handler, sprite: handler.sprite };
  }

  it("does nothing between encounters", () => {
    const { handler } = waiting();
    const { context, calls } = recordingContext();
    handler.step(0.5, frame(false), context);
    expect(calls).toEqual([]);
  });

  it("arrives fresh and unflashed on the route's beat, entering from its wave's side", () => {
    const { handler, sprite } = waiting();
    sprite.setVisible(false);
    handler.hp = 1;
    const { context, calls } = recordingContext();
    handler.step(0, frame(true, true), context);
    expect(handler.encounter).toBe(true);
    expect(handler.hp).toBe(frigateRules.hp);
    expect(sprite.texture).toBe("frigate");
    expect(sprite.visible).toBe(true);
    expect(calls.slice(0, 3)).toEqual([
      ["invalidateTarget", sprite],
      ["clearFlash", sprite],
      ["moveEnemy", sprite, frigatePosition(0, true), true, contact],
    ]);
  });

  it("ignores the beat while a frigate is already flying", () => {
    const { handler, sprite } = waiting();
    const { context, calls } = recordingContext();
    handler.step(0, frame(true), context);
    calls.length = 0;
    handler.step(0.25, frame(true, true), context);
    expect(calls.filter((c) => c[0] === "invalidateTarget" || c[0] === "clearFlash")).toEqual([]);
    expect(calls[0]).toEqual(["moveEnemy", sprite, frigatePosition(0.25 * speed, false), false, contact]);
  });

  it("leaves when its flight time runs out", () => {
    const { handler, sprite } = waiting();
    const { context, calls } = recordingContext();
    handler.step(0, frame(true), context);
    calls.length = 0;
    handler.step(lifetime, frame(false), context);
    expect(handler.encounter).toBe(false);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([["invalidateTarget", sprite]]);
  });

  it("ignites a salvo once it has settled, flaring its launchers, then launches a missile from each", () => {
    const { handler } = waiting();
    const { context, calls } = recordingContext({ x: 200, y: 500 });
    handler.step(0, frame(true), context);
    handler.step(frigateRules.transition, frame(false), context);
    expect(handler.ignition).toBeGreaterThan(0);
    expect(calls.some((c) => c[0] === "ink.fillTriangle")).toBe(true);
    calls.length = 0;
    handler.step(handler.ignition, frame(false), context);
    const launches = calls.filter((c) => c[0] === "enemyMissile" || c[0] === "playIncoming").map((c) => c[0]);
    const salvo = frigateSalvoAngles(Math.PI / 2).length;
    expect(launches).toEqual(["playIncoming", ...Array(salvo).fill("enemyMissile")]);
    const [, , , vx, vy] = calls.find((c) => c[0] === "enemyMissile") as number[];
    expect(Math.hypot(vx, vy)).toBeCloseTo(frigateRules.missileSpeed);
  });

  it("skips a salvo near a feared Warden, and ignites the next one once clear", () => {
    const { handler, sprite } = waiting();
    const fear = { x: 0, y: 0, strength: 0 };
    const { context } = recordingContext({ x: 200, y: 500 }, fear);
    handler.step(0, frame(true), context);
    Object.assign(fear, { x: sprite.x, y: sprite.y - 1, strength: 1 });
    handler.step(frigateRules.transition, frame(false), context);
    expect(handler.ignition).toBe(0);
    fear.strength = 0;
    handler.step(frigateRules.interval, frame(false), context);
    expect(handler.ignition).toBeGreaterThan(0);
  });

  it("cancels an igniting salvo when the frigate is hidden", () => {
    const { handler, sprite } = waiting();
    const { context } = recordingContext({ x: 200, y: 500 });
    handler.step(0, frame(true), context);
    handler.step(frigateRules.transition, frame(false), context);
    sprite.setVisible(false);
    handler.step(0.01, frame(false), context);
    expect(handler.ignition).toBe(0);
  });

  it("starts a flight with no encounter and full strength", () => {
    const { handler } = waiting();
    const { context } = recordingContext();
    handler.step(0, frame(true), context);
    Object.assign(handler, { hp: 1, ignition: 0.3 });
    handler.reset();
    expect(handler.encounter).toBe(false);
    expect(handler.hp).toBe(frigateRules.hp);
    expect(handler.ignition).toBe(0);
  });
});
