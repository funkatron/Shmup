import type Phaser from "phaser";
import type { EnemyHandler } from "../enemy-handler";
import type { ScoutSet } from "../encounters";
import type { FlightContext } from "../flight-context";

/** One scout of a flight set. `down` keeps it out of the sky until the next wave. */
export type Scout = {
  set: ScoutSet;
  entry: number;
  fromRight: boolean;
  leader: boolean;
  altitude: number;
  sprite: Phaser.GameObjects.Image;
  down: boolean;
};

/** Points for downing one scout. */
export const scoutKillScore = 100;

/** Every scout flight set's sprites, and how a scout takes a hit: any hit downs it. */
export class ScoutHandler implements EnemyHandler {
  scouts: Scout[] = [];

  owns(actor: Phaser.GameObjects.Image) {
    return this.scouts.some((s) => s.sprite === actor);
  }

  hit(actor: Phaser.GameObjects.Image, _damage: number, context: FlightContext) {
    const scout = this.scouts.find((s) => s.sprite === actor);
    if (!scout) return;
    context.addScore(scoutKillScore);
    scout.down = true;
    scout.sprite.setVisible(false);
    context.invalidateTarget(actor);
    context.explode(scout.sprite.x, scout.sprite.y, "scout");
  }
}
