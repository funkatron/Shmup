import { describe, expect, it } from "vitest";
import { hitSizeOf } from "../combat-clips";
import { climbRules } from "../cruise-climb";
import type { FlightContext } from "../flight-context";
import { cruiseContact, cruiseHit, cruiseHull, cruiseRules, tubeRules } from "../cruise-missile";
import { playfieldHeight } from "../resolution";
import { survivalRules } from "../survival";
import { cruiseExhaust, CruiseHandler } from "./cruise-handler";
import { fakeSprite, recordingContext } from "./test-context";

const contact = (() => undefined) as never;

function inFlight(count = 1) {
  const handler = new CruiseHandler();
  const { context, calls } = recordingContext();
  const sprites = Array.from({ length: count }, (_, i) => fakeSprite(100 + 40 * i, 14));
  for (const sprite of sprites) handler.launch(sprite, 0, 120, context);
  calls.length = 0;
  return { handler, context, calls, sprites, sprite: sprites[0] };
}

describe("cruise missiles", () => {
  it("launches at full strength as a target for locks", () => {
    const handler = new CruiseHandler();
    const { context, calls } = recordingContext();
    const sprite = fakeSprite(100, 14);
    handler.launch(sprite, 0, 120, context);
    expect(handler.missiles).toEqual([
      { sprite, hp: cruiseRules.hp, launchX: 100, vx: 0, vy: 120, age: 0, gathers: false },
    ]);
    expect(calls).toEqual([["addActor", sprite]]);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("flies straight at its speed, ageing for its exhaust", () => {
    const { handler, context, calls, sprite } = inFlight();
    handler.step(0.5, contact, context);
    expect(calls).toEqual([["moveEnemy", sprite, { x: 100, y: 74 }, false, contact]]);
    expect(handler.missiles[0].age).toBe(0.5);
  });

  it("sways about the lane it was launched in, from its phase on, and falls as fast as any other", () => {
    const handler = new CruiseHandler();
    const { context, calls } = recordingContext();
    const sprite = fakeSprite(100, 14);
    handler.launch(sprite, 0, 120, context, { sway: { reach: 20, period: 1.6, phase: Math.PI / 2 } });
    expect(sprite.x).toBeCloseTo(120);
    const xs = [0.4, 0.4, 0.4, 0.4].map((seconds) => {
      calls.length = 0;
      handler.step(seconds, contact, context);
      const to = calls[0][2] as { x: number; y: number };
      sprite.setPosition(to.x, to.y);
      return to.x;
    });
    [100, 80, 100, 120].forEach((x, index) => expect(xs[index]).toBeCloseTo(x));
    expect(sprite.y).toBeCloseTo(14 + 120 * 1.6);
  });

  // Edward, 2026-12-28: three cannon hits each.
  it("takes three cannon bolts: it flashes with the small hit sound twice, then bursts and scores", () => {
    const { handler, context, calls, sprite } = inFlight();
    handler.hit(sprite, 1, context);
    handler.hit(sprite, 1, context);
    expect(calls).toEqual([
      ["flashHull", sprite, cruiseHull],
      ["flashHull", sprite, cruiseHull],
    ]);
    expect(hitSizeOf(cruiseHull)).toBe("small");
    calls.length = 0;
    sprite.setPosition(100, 200);
    handler.hit(sprite, 1, context);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", cruiseRules.score],
      ["invalidateTarget", sprite],
      ["explode", 100, 200, "scout", "missile"],
    ]);
  });

  it("falls to one of the fighter's missiles, and to being rammed", () => {
    for (const damage of [3, survivalRules.contactDamage]) {
      const { handler, context, sprite } = inFlight();
      handler.hit(sprite, damage, context);
      expect(sprite.visible).toBe(false);
    }
  });

  it("drops a missile that was shot down: no longer a target, its sprite destroyed", () => {
    const { handler, context, calls, sprites } = inFlight(2);
    handler.hit(sprites[0], 5, context);
    calls.length = 0;
    handler.step(0.1, contact, context);
    expect(handler.missiles.map((missile) => missile.sprite)).toEqual([sprites[1]]);
    expect(calls).toContainEqual(["removeActors", [sprites[0]]]);
    // Its hit flash ends with it: a flash that outlived the sprite would try to redraw it.
    expect(calls).toContainEqual(["clearFlash", sprites[0]]);
    expect(sprites[0].destroyed).toBe(true);
    expect(handler.owns(sprites[0])).toBe(false);
  });

  it("is gone once it leaves the bottom of the playfield, dropping its locks, with no score", () => {
    const { handler, context, calls, sprite } = inFlight();
    sprite.setPosition(100, playfieldHeight + 40);
    handler.step(0.1, contact, context);
    expect(handler.missiles).toEqual([]);
    expect(calls).toContainEqual(["invalidateTarget", sprite]);
    expect(calls.some(([name]) => name === "addScore" || name === "explode")).toBe(false);
  });

  it("ignores a hit on a sprite it does not own, or on one already down", () => {
    const { handler, context, calls, sprite } = inFlight();
    handler.hit(fakeSprite(), 5, context);
    sprite.setVisible(false);
    handler.hit(sprite, 5, context);
    expect(calls).toEqual([]);
  });

  it("clears every one in flight with a burst and no score, as the shield does", () => {
    const { handler, context, calls, sprites } = inFlight(3);
    handler.clear(context);
    expect(handler.missiles).toEqual([]);
    expect(calls.filter(([name]) => name === "blast")).toHaveLength(3);
    expect(calls.some(([name]) => name === "addScore")).toBe(false);
    expect(sprites.every((sprite) => sprite.destroyed)).toBe(true);
  });

  it("starts each flight with none in the air", () => {
    const { handler, sprites } = inFlight(2);
    handler.reset();
    expect(handler.missiles).toEqual([]);
    expect(sprites.every((sprite) => sprite.destroyed)).toBe(true);
  });

  it("is easier to shoot than to be struck by", () => {
    expect(new CruiseHandler().hitArea()).toBe(cruiseHit);
    expect(new CruiseHandler().contactArea()).toBe(cruiseContact);
    expect(cruiseContact.halfWidth).toBeLessThan(cruiseHit.halfWidth);
  });

  describe("launched from a silo", () => {
    const silo = { x: 120, y: 110 };
    function climbing() {
      const handler = new CruiseHandler();
      const { context, calls } = recordingContext();
      const sprite = fakeSprite(100, climbRules.diveY).setRotation(Math.PI);
      handler.launch(sprite, 0, 200, context, { silo }, 5);
      return { handler, context, calls, sprite };
    }
    const fly = (handler: CruiseHandler, seconds: number, context: FlightContext) => {
      for (let i = 0; i < Math.round(seconds * 60); i++) handler.step(1 / 60, contact, context);
    };

    it("starts small at the silo's mouth, nose up, out of the fight", () => {
      const { handler, calls, sprite } = climbing();
      expect(sprite).toMatchObject({ x: silo.x, y: silo.y, rotation: 0 });
      expect(sprite.scaleX).toBeLessThan(0.6);
      expect(handler.diving()).toEqual([]);
      expect(calls.some(([name]) => name === "addActor")).toBe(false);
    });

    it("climbs and grows, then tips its nose down before the dive", () => {
      const { handler, context, sprite } = climbing();
      fly(handler, climbRules.seconds * 0.4, context);
      expect(sprite.y).toBeLessThan(silo.y);
      expect(sprite.rotation).toBe(0);
      const grown = sprite.scaleX;
      expect(grown).toBeGreaterThan(0.6);
      fly(handler, climbRules.seconds * 0.5, context);
      expect(sprite.rotation).toBe(Math.PI);
      expect(sprite.scaleX).toBeGreaterThan(grown);
    });

    it("dives from its own lane at full size, as a target from then on", () => {
      const { handler, context, calls, sprite } = climbing();
      fly(handler, climbRules.seconds + 1 / 60, context);
      expect(calls).toContainEqual(["addActor", sprite]);
      expect(handler.diving()).toHaveLength(1);
      expect(sprite).toMatchObject({ scaleX: 1, scaleY: 1, rotation: Math.PI, depth: 5 });
      expect(sprite.x).toBeCloseTo(100);
      expect(sprite.y).toBeCloseTo(climbRules.diveY);
      calls.length = 0;
      fly(handler, 1 / 60, context);
      const [first] = calls.filter(([name]) => name === "moveEnemy") as [string, unknown, { y: number }][];
      expect(first[2].y - sprite.y).toBeLessThan(200 / 60);
      calls.length = 0;
      fly(handler, 1, context);
      const steps = calls.filter(([name]) => name === "moveEnemy") as [string, unknown, { y: number }][];
      expect(steps.at(-1)![2].y - sprite.y).toBeCloseTo(200 / 60);
    });

    it("is cleared with the rest while it climbs", () => {
      const { handler, context, sprite } = climbing();
      handler.clear(context);
      expect(handler.missiles).toEqual([]);
      expect(sprite.destroyed).toBe(true);
    });

    it("trails its exhaust below it as it climbs, and above it as it dives", () => {
      const { handler, context } = climbing();
      expect(cruiseExhaust(handler.missiles[0]).vy).toBeLessThan(0);
      fly(handler, climbRules.seconds + 1 / 60, context);
      expect(cruiseExhaust(handler.missiles[0]).vy).toBeGreaterThan(0);
    });
  });

  it("leaves a launcher's tube small, spreads to its lane as it falls, and hurts nothing until it is there", () => {
    const handler = new CruiseHandler();
    const { context, calls } = recordingContext();
    const sprite = fakeSprite(100, 60);
    handler.launch(sprite, 0, 250, context, { tube: { x: 140, y: 60 } });
    expect(sprite).toMatchObject({ x: 140, y: 60 });
    expect(sprite.scaleX).toBe(tubeRules.startSize);
    // It can be shot from the start, but only the lanes were warned of.
    expect(calls).toContainEqual(["addActor", sprite]);
    expect(handler.contactArea(sprite)).toBeUndefined();
    const xs = Array.from({ length: 5 }, () => {
      calls.length = 0;
      handler.step(tubeRules.seconds / 4, contact, context);
      return (calls[0][2] as { x: number }).x;
    });
    xs.slice(1).forEach((x, i) => expect(x).toBeLessThanOrEqual(xs[i]));
    expect(xs.at(-1)).toBeCloseTo(100);
    expect(sprite.scaleX).toBeCloseTo(1);
    expect(handler.contactArea(sprite)).toBe(cruiseContact);
  });

  it("seeks the fighter for a while, turning no faster than it may, then flies straight on", () => {
    const handler = new CruiseHandler();
    const { context } = recordingContext({ x: 330, y: 400 });
    const sprite = fakeSprite(60, 60);
    handler.launch(sprite, 0, 190, context, { seek: { turn: 1, seconds: 0.5 }, hp: 2 });
    const heading = () => Math.atan2(handler.missiles[0].vy, handler.missiles[0].vx);
    let last = heading();
    for (let i = 0; i < 30; i++) {
      handler.step(1 / 60, contact, context);
      expect(Math.abs(heading() - last)).toBeLessThanOrEqual(1 / 60 + 1e-9);
      last = heading();
    }
    expect(last).toBeCloseTo(Math.PI / 2 - 0.5, 1);
    for (let i = 0; i < 10; i++) handler.step(1 / 60, contact, context);
    expect(Math.abs(heading() - last)).toBeLessThan(0.02);
    expect(Math.hypot(handler.missiles[0].vx, handler.missiles[0].vy)).toBeCloseTo(190);
    handler.hit(sprite, 1, context);
    handler.hit(sprite, 1, context);
    expect(sprite.visible).toBe(false);
  });
});
