import type Phaser from "phaser";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import { frigateRules } from "../frigate";

/** Points for downing the frigate. */
export const frigateKillScore = 400;

/**
 * The frigate's sprite and the state its hit touches. During its encounter the frigate has hit
 * points, and downing it also cancels a salvo that is igniting; a hit at any other time downs it
 * outright.
 */
export class FrigateHandler implements EnemyHandler {
  /** Set by the scene when it creates the frigate's sprite. */
  sprite!: Phaser.GameObjects.Image;
  hp = frigateRules.hp;
  /** True from the frigate's arrival until it is downed or its flight time runs out. */
  encounter = false;
  /** Seconds until an igniting salvo launches; zero when none is igniting. */
  ignition = 0;

  owns(actor: Phaser.GameObjects.Image) {
    return actor === this.sprite;
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    if (!this.owns(actor)) return;
    if (this.encounter) {
      this.hp = Math.max(0, this.hp - damage);
      if (this.hp > 0) {
        context.flashHull(actor, "frigate");
        return;
      }
      this.ignition = 0;
    }
    context.addScore(frigateKillScore);
    this.sprite.setVisible(false);
    context.invalidateTarget(actor);
    context.explode(this.sprite.x, this.sprite.y, "raider", "frigate");
  }
}
