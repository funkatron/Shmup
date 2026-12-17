import type Phaser from "phaser";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";

/** One stalker of the wave. It shrugs off hits until `ready`, when its approach is over. */
export type Stalker = { sprite: Phaser.GameObjects.Image; hp: number; cooldown: number; ready: boolean };

/** Points for downing one stalker. */
export const stalkerKillScore = 250;

/** The stalker wave's sprites and how a stalker takes a hit. */
export class StalkerHandler implements EnemyHandler {
  stalkers: Stalker[] = [];

  owns(actor: Phaser.GameObjects.Image) {
    return this.stalkers.some((s) => s.sprite === actor);
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    const stalker = this.stalkers.find((s) => s.sprite === actor);
    if (!stalker?.ready) return;
    stalker.hp = Math.max(0, stalker.hp - damage);
    if (stalker.hp > 0) {
      context.flashHull(actor, "raider");
      return;
    }
    actor.setVisible(false);
    context.addScore(stalkerKillScore);
    context.invalidateTarget(actor);
    context.explode(actor.x, actor.y, "raider", "stalker");
  }
}
