import type Phaser from "phaser";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import { patrolCondition } from "../patrol-warden";

/** Points for downing the Warden patrol. */
export const patrolKillScore = 400;

/** The Warden patrol's sprite and hit points, and how it takes a hit: its hull cracks as it weakens. */
export class PatrolHandler implements EnemyHandler {
  /** Set by the scene when it creates the patrol's sprite. */
  sprite!: Phaser.GameObjects.Image;
  hp = 0;

  owns(actor: Phaser.GameObjects.Image) {
    return actor === this.sprite;
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    if (!this.owns(actor)) return;
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp > 0) {
      context.flashHull(actor, patrolCondition(this.hp).cracked ? "warden-cracked" : "warden");
      return;
    }
    context.countWarden();
    context.addScore(patrolKillScore);
    actor.setVisible(false);
    context.invalidateTarget(actor);
    context.explode(actor.x, actor.y, "raider", "patrol");
  }
}
