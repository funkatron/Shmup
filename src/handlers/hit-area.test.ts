import { describe, expect, it } from "vitest";
import type { HitArea } from "../enemy-handler";
import { type EnemyKind, bastionGunHit, enemyWidths, hitHalfHeight, hitHalfWidth } from "../encounters";
import { hullHit } from "../hull-art";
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

  it("give the Wardens their hulls' areas and the Reaper and roof guns their fixed boxes", () => {
    expect(new BossHandler().hitArea()).toEqual(hullHit("warden", superWardenWidth));
    expect(new PatrolHandler().hitArea()).toEqual(hullHit("warden", patrolWidth));
    expect(new ReaperHandler().hitArea()).toEqual(reaperHit);
    expect(new BastionHandler().hitArea()).toEqual(bastionGunHit);
  });
});
