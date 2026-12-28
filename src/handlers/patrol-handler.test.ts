import { describe, expect, it } from "vitest";
import { newPatrolState, patrolCondition, patrolRules } from "../patrol-warden";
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

describe("Warden patrol's flight", () => {
  function patrol() {
    const handler = new PatrolHandler();
    handler.sprite = fakeSprite(0, 0).setVisible(false);
    return handler;
  }

  it("flies off up the screen when told to leave, without firing, and is then gone", () => {
    const handler = patrol();
    const { context, calls } = recordingContext();
    handler.arrive(context);
    for (let i = 0; i < 300; i++) handler.step(1 / 60, context);
    calls.length = 0;
    handler.leave();
    const last = handler.sprite.y;
    let frames = 0;
    while (handler.sprite.visible && frames < 600) {
      handler.step(1 / 60, context);
      frames++;
    }
    expect(handler.sprite.y).toBeLessThan(last);
    expect(frames).toBeLessThan(180);
    expect(calls.filter(([name]) => name === "enemyShot")).toEqual([]);
    expect(calls).toContainEqual(["invalidateTarget", handler.sprite]);
    // The next one comes to fight.
    handler.arrive(context);
    for (let i = 0; i < 300; i++) handler.step(1 / 60, context);
    expect(handler.sprite.visible).toBe(true);
    expect(calls.some(([name]) => name === "enemyShot")).toBe(true);
  });

  it("starts each flight with no patrol out", () => {
    const handler = patrol();
    handler.hp = 7;
    handler.reset();
    expect(handler.hp).toBe(0);
  });

  it("lifts off from its hangar's doors at full strength, unflashed, with a growl", () => {
    const handler = patrol();
    handler.state.age = 99;
    const { context, calls } = recordingContext();
    handler.arrive(context, { x: 172, y: 121 });
    expect(handler.hp).toBe(patrolRules.hp);
    expect(handler.state).toEqual(newPatrolState());
    expect([handler.sprite.x, handler.sprite.y, handler.sprite.visible]).toEqual([172, 121, true]);
    expect(calls).toEqual([
      ["clearFlash", handler.sprite],
      ["cue", "wardenGrowl"],
    ]);
  });

  it("is small in its hangar, with a hit area to match, and full size on its patrol", () => {
    const handler = patrol();
    const { context } = recordingContext();
    const full = handler.hitArea().halfWidth;
    handler.arrive(context, { x: 180, y: 120 });
    const [size, area] = [handler.sprite.scale, handler.hitArea().halfWidth];
    for (let i = 0; i < 100; i++) handler.step(1 / 60, context);
    expect(handler.sprite.scale).toBeGreaterThan(size);
    expect(area / full).toBeCloseTo(size / handler.sprite.scale);
    expect(handler.hitArea().halfWidth).toBeCloseTo(full);
  });

  it("lifts off in shadow and is in full colour before it can fire", () => {
    const handler = patrol();
    const { context, calls } = recordingContext();
    handler.arrive(context, { x: 180, y: 120 });
    const tints = [handler.sprite.tint as unknown as number];
    while (!calls.some(([name]) => name === "enemyShot")) {
      handler.step(1 / 60, context);
      tints.push(handler.sprite.tint as unknown as number);
    }
    expect(tints[0]).toBeLessThan(0x808080);
    expect(tints).toEqual([...tints].sort((a, b) => a - b));
    expect(tints.at(-1)).toBe(0xffffff);
  });

  it("does nothing while no patrol is out", () => {
    const handler = patrol();
    const { context, calls } = recordingContext();
    handler.step(1 / 60, context);
    expect(calls).toEqual([]);
  });

  it("draws its health bar, the fill scaled by its health", () => {
    const handler = patrol();
    const { context, calls } = recordingContext();
    handler.arrive(context);
    handler.hp = patrolRules.hp / 2;
    calls.length = 0;
    handler.step(1 / 60, context);
    const bars = calls.filter(([name]) => name === "ink.fillRect");
    expect(bars).toHaveLength(2);
    const [, , , full] = bars[0] as number[];
    const [, , , filled] = bars[1] as number[];
    expect(filled / full).toBeCloseTo(patrolCondition(handler.hp).health);
  });

  it("fires fans with one sound before each fan's rounds", () => {
    const handler = patrol();
    const { context, calls } = recordingContext();
    handler.arrive(context);
    for (let i = 0; i < 1200 && !calls.some(([name]) => name === "enemyShot"); i++) handler.step(1 / 60, context);
    const sound = calls.findIndex(([name]) => name === "playIncoming");
    expect(sound).toBeGreaterThan(-1);
    expect(calls[sound + 1][0]).toBe("enemyShot");
  });
});
