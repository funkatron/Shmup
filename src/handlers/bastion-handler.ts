import type Phaser from "phaser";
import type { BastionGun } from "../bastion";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";

/** A roof gun: its sprite and its aiming and firing state. */
export type RoofGun = BastionGun & { sprite: Phaser.GameObjects.Image };

/** A Bastion installation: the guns on one valley roof. */
export type Bastion = { guns: RoofGun[] };

/** Points for silencing an installation's last gun. */
export const bastionKillScore = 400;

/**
 * The valley's Bastion installations, keyed by their roof's obstacle entry, and how a roof gun
 * takes a hit: it falls at zero with a blast, and the installation scores once its last gun falls.
 */
export class BastionHandler implements EnemyHandler {
  bastions = new Map<number, Bastion>();

  owns(actor: Phaser.GameObjects.Image) {
    for (const installation of this.bastions.values())
      if (installation.guns.some((g) => g.sprite === actor)) return true;
    return false;
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    for (const installation of this.bastions.values()) {
      const gun = installation.guns.find((g) => g.sprite === actor);
      if (!gun) continue;
      gun.hp = Math.max(0, gun.hp - damage);
      if (gun.hp > 0) return;
      gun.sprite.setVisible(false);
      context.invalidateTarget(gun.sprite);
      context.blast(actor.x, actor.y, "bastion");
      if (installation.guns.every((g) => g.hp === 0)) {
        context.addScore(bastionKillScore);
        context.recordKill("bastion");
      }
      return;
    }
  }
}
