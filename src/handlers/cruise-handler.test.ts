import { describe, expect, it } from "vitest";
import { hitSizeOf } from "../combat-clips";
import { cruiseContact, cruiseHit, cruiseHull, cruiseRules } from "../cruise-missile";
import { playfieldHeight } from "../resolution";
import { survivalRules } from "../survival";
import { CruiseHandler } from "./cruise-handler";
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
    expect(handler.missiles).toEqual([{ sprite, hp: cruiseRules.hp, launchX: 100, vx: 0, vy: 120, age: 0 }]);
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
    handler.launch(sprite, 0, 120, context, { reach: 20, period: 1.6, phase: Math.PI / 2 });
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
});
