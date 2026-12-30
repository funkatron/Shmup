import { describe, expect, it } from "vitest";
import { valleyStart } from "../meridian";
import { stalkerRules } from "../stalker";
import { StalkerHandler, stalkerKillScore } from "./stalker-handler";
import { fakeSprite, recordingContext } from "./test-context";
import { pinRules } from "../test-rules";

pinRules();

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

describe("stalker wave's flight", () => {
  const inValley = { elapsed: valleyStart + 1, untilBoss: 100, wave: () => true };
  const frame = 1 / 60;

  function fresh() {
    const handler = new StalkerHandler(1, 56);
    handler.reset(() => fakeSprite(180, -100));
    for (const s of handler.stalkers) s.sprite.setVisible(false);
    return handler;
  }

  /** Steps `seconds` of flight in frames, keeping every call. */
  function fly(handler: StalkerHandler, seconds: number, context = recordingContext()) {
    for (let t = 0; t < seconds; t += frame) handler.step(frame, inValley, context.context);
    return context;
  }

  it("starts each flight with a hidden wave and its clocks at zero", () => {
    const handler = new StalkerHandler();
    handler.age = 3;
    handler.wave = 4;
    handler.reset(() => fakeSprite());
    expect(handler.stalkers).toHaveLength(stalkerRules.count);
    expect([handler.age, handler.wave]).toEqual([0, 0]);
  });

  it("stands down before the Lower Valley, dropping its stalkers from the targets", () => {
    const handler = fresh();
    handler.age = 2;
    const { context, calls } = recordingContext();
    handler.step(frame, { ...inValley, elapsed: valleyStart - 1 }, context);
    expect(handler.age).toBe(0);
    expect(calls).toEqual([["removeActors", handler.stalkers.map((s) => s.sprite)]]);
  });

  it("stands down three seconds before the Super Warden", () => {
    const handler = fresh();
    const { context } = recordingContext();
    handler.step(frame, { ...inValley, untilBoss: 3 }, context);
    expect(handler.wave).toBe(0);
  });

  it("begins a full-strength wave on its first valley frame", () => {
    const handler = fresh();
    const { context, calls } = recordingContext();
    handler.step(frame, inValley, context);
    expect(handler.wave).toBe(1);
    expect(handler.stalkers.every((s) => s.hp === stalkerRules.hp && !s.ready)).toBe(true);
    expect(calls).toContainEqual(["clearFlash", handler.stalkers[0].sprite]);
  });

  it("starts a wave at once as a pass begins, unless one is still flying", () => {
    const handler = fresh();
    const { context } = recordingContext();
    // A wave the roster left out: its stalkers stay hidden, so the next pass may start its own.
    handler.step(frame, { ...inValley, wave: () => false }, context);
    for (let i = 0; i < 120; i++) handler.step(frame, { ...inValley, wave: () => false }, context);
    expect(handler.wave).toBe(1);
    handler.passBegins();
    handler.step(frame, inValley, context);
    expect(handler.wave).toBe(2);
    expect(handler.stalkers.every((s) => s.hp === stalkerRules.hp)).toBe(true);
    fly(handler, 2);
    expect(handler.stalkers.some((s) => s.sprite.visible)).toBe(true);
    handler.passBegins();
    handler.step(frame, inValley, context);
    expect(handler.wave).toBe(2);
  });

  it("keeps a wave the roster leaves out hidden", () => {
    const handler = fresh();
    const { context, calls } = recordingContext();
    for (let i = 0; i < 300; i++) handler.step(frame, { ...inValley, wave: () => false }, context);
    expect(handler.stalkers.some((s) => s.sprite.visible)).toBe(false);
    expect(calls.some(([name]) => name === "groundShadow" || name === "enemyShot")).toBe(false);
  });

  it("climbs with a shadow, and becomes a target only once its approach is over", () => {
    const handler = fresh();
    const recording = fly(handler, 1);
    expect(recording.calls.some(([name]) => name === "groundShadow")).toBe(true);
    expect(recording.calls.some(([name]) => name === "addActor")).toBe(false);
    fly(handler, stalkerRules.approach + 2, recording);
    const first = handler.stalkers[0];
    expect(first.ready).toBe(true);
    expect(recording.calls).toContainEqual(["addActor", first.sprite]);
  });

  it("fires a fan of rounds with one sound once ready", () => {
    const handler = fresh();
    const { calls } = fly(handler, stalkerRules.approach + stalkerRules.interval + 2);
    const firstShot = calls.findIndex(([name]) => name === "enemyShot");
    expect(firstShot).toBeGreaterThan(-1);
    const volley = calls.slice(
      firstShot,
      calls.findIndex(([name], i) => i > firstShot && name !== "enemyShot"),
    );
    expect(volley.length).toBeGreaterThan(1);
    expect(calls[firstShot + volley.length]).toEqual(["playIncoming"]);
  });
});
