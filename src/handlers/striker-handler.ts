import type Phaser from "phaser";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";

/** One striker of the squadron; its sprite stays hidden until its wave launches it. */
export type Striker = { sprite: Phaser.GameObjects.Image; hp: number; cooldown: number };

/** Points for downing one striker. */
export const strikerKillScore = 100;

/** The striker squadron's sprites and how a striker takes a hit. */
export class StrikerHandler implements EnemyHandler {
  strikers: Striker[] = [];

  owns(actor: Phaser.GameObjects.Image) {
    return this.strikers.some((s) => s.sprite === actor);
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    const striker = this.strikers.find((s) => s.sprite === actor);
    if (!striker) return;
    striker.hp = Math.max(0, striker.hp - damage);
    if (striker.hp > 0) {
      context.flashHull(actor, "raider");
      return;
    }
    actor.setVisible(false);
    context.addScore(strikerKillScore);
    context.invalidateTarget(actor);
    context.explode(actor.x, actor.y, "raider", "striker");
  }
}
