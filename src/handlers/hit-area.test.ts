import { describe, expect, it } from "vitest";
import { coreArea, type HitArea, standardLockBrackets } from "../enemy-handler";
import { type EnemyKind, bastionGunHit, enemyWidths, hitHalfHeight, hitHalfWidth } from "../encounters";
import { hullHit } from "../hull-art";
import { patrolEntrySeconds } from "../patrol-warden";
import { superWardenEntrySeconds } from "../super-warden";
import { BastionHandler } from "./bastion-handler";
import { BossHandler, superWardenWidth } from "./boss-handler";
import { CarrierHandler } from "./carrier-handler";
import { FrigateHandler } from "./frigate-handler";
import { PatrolHandler, patrolWidth } from "./patrol-handler";
import { RaiderHandler } from "./raider-handler";
import { ReaperHandler, reaperHit } from "./reaper-handler";
import { ScoutHandler } from "./scout-handler";
import { StalkerHandler } from "./stalker-handler";
import { StrikerHandler } from "./striker-handler";
import { fakeSprite } from "./test-context";

// Each kind's handler built with a tuned width, so the test sees that width reach the hit area.
const tuned = (width: number): readonly (readonly [EnemyKind, { hitArea(actor: unknown): HitArea }])[] => [
  ["scout", new ScoutHandler(1, width)],
  ["raider", new RaiderHandler(1, width)],
  ["frigate", new FrigateHandler(1, width)],
  ["carrier", new CarrierHandler(1, width)],
  ["striker", new StrikerHandler(1, width)],
  ["stalker", new StalkerHandler(1, width)],
];

describe("enemy hit areas", () => {
  it("size each flying kind's area from its tuned width", () => {
    for (const [kind, handler] of tuned(enemyWidths.raider * 1.5)) {
      const width = enemyWidths.raider * 1.5;
      expect(handler.hitArea(fakeSprite()), kind).toEqual({
        halfWidth: hitHalfWidth(kind, width),
        halfHeight: hitHalfHeight(kind, width),
      });
    }
  });

  it("grow with a wider tuned width", () => {
    const narrow = tuned(40);
    const wide = tuned(80);
    narrow.forEach(([kind, handler], i) => {
      expect(wide[i][1].hitArea(fakeSprite()).halfWidth, kind).toBeGreaterThan(handler.hitArea(fakeSprite()).halfWidth);
    });
  });

  it("keep the Super Warden as large a target as it was before its redesign", () => {
    const now = new BossHandler().hitArea();
    const before = hullHit("warden", superWardenWidth);
    expect(now.halfWidth).toBeCloseTo(before.halfWidth);
    expect(Math.abs(now.halfHeight - before.halfHeight)).toBeLessThan(1);
  });

  it("give the Wardens their hulls' areas and the Reaper and roof guns their fixed boxes", () => {
    expect(new BossHandler().hitArea()).toEqual(hullHit("superWarden", superWardenWidth));
    expect(new PatrolHandler().hitArea()).toEqual(hullHit("warden", patrolWidth));
    expect(new ReaperHandler().hitArea()).toEqual(reaperHit);
    expect(new BastionHandler().hitArea()).toEqual(bastionGunHit);
  });
});

describe("contact areas", () => {
  const core = ({ halfWidth, halfHeight }: HitArea) => ({
    halfWidth: expect.closeTo(halfWidth * 0.6),
    halfHeight: expect.closeTo(halfHeight * 0.6),
  });

  it("are the middle 60% of each flying enemy's hit area", () => {
    const flying = [
      new ScoutHandler(1, 40),
      new RaiderHandler(1, 40),
      new FrigateHandler(1, 40),
      new CarrierHandler(1, 40),
      new StrikerHandler(1, 40),
      new ReaperHandler(),
    ];
    for (const handler of flying) expect(handler.contactArea(fakeSprite())).toEqual(core(handler.hitArea()));
  });

  it("wait until a stalker has finished climbing", () => {
    const stalkers = new StalkerHandler(1, 40);
    const sprite = fakeSprite();
    stalkers.stalkers = [{ sprite, hp: 1, cooldown: 1, ready: false }];
    expect(stalkers.contactArea(sprite)).toBeUndefined();
    stalkers.stalkers[0].ready = true;
    expect(stalkers.contactArea(sprite)).toEqual(core(stalkers.hitArea()));
  });

  it("wait until a patrol Warden is out of its hangar", () => {
    const patrol = new PatrolHandler();
    patrol.state.age = patrolEntrySeconds - 0.01;
    expect(patrol.contactArea()).toBeUndefined();
    patrol.state.age = patrolEntrySeconds;
    expect(patrol.contactArea()).toEqual(core(patrol.hitArea()));
  });

  it("wait until the Super Warden has dropped in", () => {
    const boss = new BossHandler();
    boss.state.age = superWardenEntrySeconds - 0.01;
    expect(boss.contactArea()).toBeUndefined();
    boss.state.age = superWardenEntrySeconds;
    expect(boss.contactArea()).toEqual(core(boss.hitArea()));
  });

  it("are left out for ground guns", () => {
    expect("contactArea" in new BastionHandler()).toBe(false);
  });

  it("take the share they are given", () => {
    expect(coreArea({ halfWidth: 20, halfHeight: 8 }, 0.5)).toEqual({ halfWidth: 10, halfHeight: 4 });
  });
});

describe("lock brackets", () => {
  const area = { halfWidth: 20, halfHeight: 9 };

  it("sit just outside a standard enemy's hit area and around its sprite's height", () => {
    const tall = Object.assign(fakeSprite(), { displayHeight: 40 });
    expect(standardLockBrackets(area, tall)).toEqual({ halfWidth: 24, halfHeight: 22 });
  });

  it("are never shorter than a small ship's", () => {
    const flat = Object.assign(fakeSprite(), { displayHeight: 4 });
    expect(standardLockBrackets(area, flat).halfHeight).toBe(11);
  });

  it("span the Super Warden's whole hull", () => {
    const boss = new BossHandler();
    boss.sprite = Object.assign(fakeSprite(), { displayHeight: 180 });
    expect(boss.lockBrackets()).toEqual({ halfWidth: superWardenWidth / 2, halfHeight: 90 });
  });

  it("span the patrol's whole width at the standard height", () => {
    const patrol = new PatrolHandler();
    const sprite = Object.assign(fakeSprite(), { displayHeight: 40 });
    expect(patrol.lockBrackets(sprite)).toEqual({ halfWidth: patrolWidth / 2, halfHeight: 22 });
    expect(patrol.lockBrackets(sprite).halfWidth).toBeGreaterThan(patrol.hitArea().halfWidth);
  });
});
