import type Phaser from "phaser";
import { carrierRules } from "../carrier";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";

/** Points for downing the carrier. */
export const carrierKillScore = 500;

/**
 * The carrier's sprite and hit points. It flashes while it holds; downing it drops the next
 * power-up chip where it fell.
 */
export class CarrierHandler implements EnemyHandler {
  /** Set by the scene when it creates the carrier's sprite. */
  sprite!: Phaser.GameObjects.Image;
  hp = carrierRules.hp;

  owns(actor: Phaser.GameObjects.Image) {
    return actor === this.sprite;
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    if (!this.owns(actor)) return;
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp > 0) {
      context.flashHull(actor, "carrier");
      return;
    }
    context.addScore(carrierKillScore);
    this.sprite.setVisible(false);
    context.invalidateTarget(actor);
    context.explode(this.sprite.x, this.sprite.y, "carrier");
    context.dropChip(this.sprite.x, this.sprite.y);
  }
}
