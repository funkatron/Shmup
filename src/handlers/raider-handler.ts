import type Phaser from "phaser";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import { raiderRules } from "../raider";

/** Points for downing the raider. */
export const raiderKillScore = 200;

/** The raider's sprite and hit points. It flashes while it holds and is downed at zero. */
export class RaiderHandler implements EnemyHandler {
  /** Set by the scene when it creates the raider's sprite. */
  sprite!: Phaser.GameObjects.Image;
  hp = raiderRules.hp;

  owns(actor: Phaser.GameObjects.Image) {
    return actor === this.sprite;
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    if (!this.owns(actor)) return;
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp > 0) {
      context.flashHull(actor, "raider");
      return;
    }
    context.addScore(raiderKillScore);
    this.sprite.setVisible(false);
    context.invalidateTarget(actor);
    context.explode(this.sprite.x, this.sprite.y, "raider");
  }
}
