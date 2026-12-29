import type Phaser from "phaser";
import {
  bastionGunOffset,
  bastionMuzzle,
  bastionRecoil,
  bastionRules,
  newBastionGun,
  stepBastionGun,
  type BastionGun,
} from "../bastion";
import { drawBastionBase, drawBastionTurret } from "../enemy-art";
import { bastionGunHit } from "../encounters";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";

/** A roof gun: its sprite and its aiming and firing state. */
export type RoofGun = BastionGun & { sprite: Phaser.GameObjects.Image };

/** A Bastion installation: the guns on one valley roof. */
export type Bastion = { guns: RoofGun[] };

/** Points for silencing an installation's last gun. */
export const bastionKillScore = 400;
/** A gun's aim line while it charges. */
const aimLine = { width: 1, colour: 0xff9850, alpha: 0.45, length: 500 };
/** The installation's health bar, centred above its roof mount. */
const healthBar = { width: 76, height: 3, rise: 19, back: 0x382d30, fill: 0xe5a269 };
/** Guns mount this far below the lower edge of their roof. */
const mountDrop = 15;

/** A side roof that can carry an installation, where it stands this frame. */
export type BastionRoof = {
  /** The roof's obstacle entry, which keys its installation. */
  entry: number;
  /** The centre of the roof's lower edge, in screen pixels. */
  x: number;
  y: number;
};

/** What the scene tells the Bastions each frame. */
export type BastionFrame = {
  /** The standing side roofs on screen; installations on any other roof are removed. */
  roofs: readonly BastionRoof[];
  /** Whether this pass's roster includes Bastions, asked only when a new roof needs guns. */
  roster: () => boolean;
  /** Makes a hidden gun sprite. */
  makeGun: () => Phaser.GameObjects.Image;
};

/**
 * The valley's Bastion installations, keyed by their roof's obstacle entry, and how a roof gun
 * takes a hit: it falls at zero with a blast, and the installation scores once its last gun falls.
 */
export class BastionHandler implements EnemyHandler {
  bastions = new Map<number, Bastion>();

  /** Starts a flight with no installations. */
  reset() {
    this.bastions.clear();
  }

  /**
   * Removes installations whose roofs have gone, arms new roofs, then aims, charges and fires each
   * standing gun and draws the installation over the ground.
   */
  step(seconds: number, frame: BastionFrame, context: FlightContext) {
    for (const [entry, installation] of this.bastions) {
      if (frame.roofs.some((roof) => roof.entry === entry)) continue;
      const sprites = installation.guns.map((g) => g.sprite);
      context.removeActors(sprites);
      for (const g of installation.guns) {
        context.invalidateTarget(g.sprite);
        g.sprite.destroy();
      }
      this.bastions.delete(entry);
    }
    for (const roof of frame.roofs) {
      let installation = this.bastions.get(roof.entry);
      if (!installation && !frame.roster()) continue;
      if (!installation) {
        installation = {
          guns: Array.from({ length: bastionRules.guns }, (_, i) => {
            const sprite = frame.makeGun();
            context.addActor(sprite);
            return { sprite, ...newBastionGun(i) };
          }),
        };
        this.bastions.set(roof.entry, installation);
      }
      this.stepInstallation(seconds, installation, roof.x, roof.y + mountDrop, context);
    }
  }

  private stepInstallation(seconds: number, installation: Bastion, x: number, y: number, context: FlightContext) {
    const ink = context.stageInk;
    drawBastionBase(
      ink,
      x,
      y,
      installation.guns.some((g) => g.hp > 0),
    );
    for (const [i, g] of installation.guns.entries()) {
      const gx = x + bastionGunOffset(i);
      g.sprite.setPosition(gx, y).setVisible(g.hp > 0);
      if (g.hp <= 0) {
        drawBastionTurret(ink, gx, y, g.angle, 0, -1, 0);
        continue;
      }
      const step = stepBastionGun(g, gx, y, seconds, context.ship);
      if (step.charging)
        ink
          .lineStyle(aimLine.width, aimLine.colour, aimLine.alpha)
          .lineBetween(gx, y, gx + aimLine.length * Math.cos(g.angle), y + aimLine.length * Math.sin(g.angle));
      if (step.fan && !context.holdsFire({ x: gx, y })) {
        for (const a of step.fan)
          context.enemyShot(
            gx + bastionMuzzle * Math.cos(g.angle),
            y + bastionMuzzle * Math.sin(g.angle),
            bastionRules.shotSpeed * Math.cos(a),
            bastionRules.shotSpeed * Math.sin(a),
          );
        context.playIncoming();
      }
      drawBastionTurret(ink, gx, y, g.angle, g.hp, g.charge, bastionRecoil(g));
    }
    const left = x - healthBar.width / 2,
      top = y - healthBar.rise;
    ink.fillStyle(healthBar.back, 1).fillRect(left, top, healthBar.width, healthBar.height);
    ink
      .fillStyle(healthBar.fill, 1)
      .fillRect(
        left,
        top,
        (healthBar.width * installation.guns.reduce((sum, g) => sum + g.hp, 0)) /
          (bastionRules.hp * installation.guns.length),
        healthBar.height,
      );
  }

  hitArea() {
    return bastionGunHit;
  }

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
      if (gun.hp > 0) {
        context.playEnemyHit("small");
        return;
      }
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
