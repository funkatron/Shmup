import { describe, expect, it } from "vitest";
import { strikerLaunchDelay, strikerRules, strikerWaveSeconds } from "../striker";
import { StrikerHandler, strikerKillScore } from "./striker-handler";
import { fakeSprite, recordingContext } from "./test-context";

function squadron(hp: number) {
  const handler = new StrikerHandler();
  const sprite = fakeSprite(120, 80);
  handler.strikers = [{ sprite, hp, cooldown: 0 }];
  return { handler, sprite };
}

describe("striker handler", () => {
  it("owns only its squadron's sprites", () => {
    const { handler, sprite } = squadron(3);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("flashes a striker that survives a hit, without scoring", () => {
    const { handler, sprite } = squadron(3);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 2, context);
    expect(handler.strikers[0].hp).toBe(1);
    expect(sprite.visible).toBe(true);
    expect(calls).toEqual([["flashHull", sprite, "raider"]]);
  });

  it("downs a striker at zero: hides it, scores, drops its locks and explodes where it was", () => {
    const { handler, sprite } = squadron(2);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 5, context);
    expect(handler.strikers[0].hp).toBe(0);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", strikerKillScore],
      ["invalidateTarget", sprite],
      ["explode", 120, 80, "raider", "striker"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = squadron(3);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.strikers[0].hp).toBe(3);
    expect(calls).toEqual([]);
  });
});

describe("striker squadron's flight", () => {
  const speed = 1;
  const width = 24;
  const flying = { untilBoss: 100, squadron: () => true };

  function launched() {
    const handler = new StrikerHandler(speed, width);
    handler.reset(() => fakeSprite(180, -100));
    for (const s of handler.strikers) s.sprite.setVisible(false);
    return handler;
  }

  it("starts each flight with a hidden squadron on a fresh launch clock", () => {
    const handler = new StrikerHandler(speed, width);
    handler.age = 7;
    handler.mirror = -1;
    let made = 0;
    handler.reset(() => {
      made++;
      return fakeSprite();
    });
    expect(made).toBe(strikerRules.count);
    expect(handler.strikers.every((s) => s.hp === 0)).toBe(true);
    expect([handler.age, handler.mirror]).toEqual([0, 1]);
  });

  it("launches nothing before the launch delay", () => {
    const handler = launched();
    const { context, calls } = recordingContext();
    handler.step(strikerLaunchDelay / 2, flying, context);
    expect(handler.strikers.some((s) => s.sprite.visible)).toBe(false);
    expect(calls).toEqual([]);
  });

  it("launches a full-strength wave at the delay, sweeping the other way, sized to the tuned width", () => {
    const handler = launched();
    const { context, calls } = recordingContext();
    handler.step(strikerLaunchDelay, flying, context);
    expect(handler.mirror).toBe(-1);
    for (const s of handler.strikers) {
      expect(s.hp).toBe(strikerRules.hp);
      expect(s.sprite.visible).toBe(true);
      expect(s.sprite.texture).toBe("raider");
      expect(s.sprite.scale).toBeCloseTo(width / s.sprite.width);
    }
    const first = handler.strikers[0].sprite;
    expect(calls).toContainEqual(["invalidateTarget", first]);
    expect(calls).toContainEqual(["clearFlash", first]);
  });

  it("launches the wave hidden when the pass's roster leaves strikers out", () => {
    const handler = launched();
    const { context } = recordingContext();
    handler.step(strikerLaunchDelay, { untilBoss: 100, squadron: () => false }, context);
    expect(handler.strikers.some((s) => s.sprite.visible)).toBe(false);
  });

  it("starts its launch clock again as a pass begins, unless a squadron is still flying", () => {
    const handler = launched();
    const { context } = recordingContext();
    handler.age = 9;
    handler.passBegins();
    expect(handler.age).toBe(0);
    handler.step(strikerLaunchDelay, flying, context);
    expect(handler.strikers.every((s) => s.sprite.visible)).toBe(true);
    handler.step(1, flying, context);
    handler.passBegins();
    expect(handler.age).toBe(strikerLaunchDelay + 1);
  });

  it("relaunches once a wave's time is up", () => {
    const handler = launched();
    const { context } = recordingContext();
    handler.step(strikerLaunchDelay, flying, context);
    handler.step(strikerWaveSeconds(speed), flying, context);
    expect(handler.mirror).toBe(1);
    expect(handler.age).toBe(strikerLaunchDelay);
  });

  it("fires aimed rounds with their sound once a striker is in range", () => {
    const handler = launched();
    const { context, calls } = recordingContext({ x: 180, y: 600 });
    handler.step(strikerLaunchDelay, flying, context);
    for (let i = 0; i < 600 && !calls.some(([name]) => name === "enemyShot"); i++) {
      handler.step(1 / 60, flying, context);
    }
    const shot = calls.findIndex(([name]) => name === "enemyShot");
    expect(shot).toBeGreaterThan(-1);
    expect(calls[shot + 1]).toEqual(["playIncoming"]);
    const [, , y, vx, vy] = calls[shot] as number[];
    expect(Math.hypot(vx, vy)).toBeCloseTo(strikerRules.shotSpeed);
    expect(vy).toBeGreaterThan(0);
    expect(y).toBeLessThan(600);
  });

  it("hides the squadron once the Super Warden arrives", () => {
    const handler = launched();
    const { context, calls } = recordingContext();
    handler.step(strikerLaunchDelay, flying, context);
    calls.length = 0;
    handler.step(1 / 60, { untilBoss: 0, squadron: () => true }, context);
    expect(handler.strikers.some((s) => s.sprite.visible)).toBe(false);
    expect(calls).toEqual([]);
  });
});
