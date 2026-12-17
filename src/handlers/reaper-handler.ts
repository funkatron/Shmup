import type Phaser from "phaser";
import type { EnemyHandler } from "../enemy-handler";
import type { ReaperLane } from "../encounters";
import type { FlightContext } from "../flight-context";
import { reaperCrackedShare, reaperRules, type ReaperState } from "../reaper";

/** One Reaper of the route: the valley's opener or one of the twins. */
export type Reaper = ReaperState & {
  sprite: Phaser.GameObjects.Image;
  arrives: number;
  lane: ReaperLane;
  firstCooldown: number;
  spawned: boolean;
  hp: number;
  bladeHit: boolean;
};

/** Points for downing one Reaper. */
export const reaperKillScore = 750;

/** The route's Reapers, and how a Reaper takes a hit: its hull cracks below a share of its hit points. */
export class ReaperHandler implements EnemyHandler {
  reapers: Reaper[] = [];

  owns(actor: Phaser.GameObjects.Image) {
    return this.reapers.some((r) => r.sprite === actor);
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    const reaper = this.reapers.find((r) => r.sprite === actor);
    if (!reaper) return;
    reaper.hp = Math.max(0, reaper.hp - damage);
    if (reaper.hp > 0) {
      context.flashHull(actor, reaper.hp / reaperRules.hp <= reaperCrackedShare ? "warden-cracked" : "warden");
      return;
    }
    actor.setVisible(false);
    context.addScore(reaperKillScore);
    context.invalidateTarget(actor);
    context.explode(actor.x, actor.y, "carrier", "reaper");
  }
}
