import type Phaser from "phaser";
import {
  cruiseContact,
  cruiseGone,
  cruiseHit,
  cruiseHull,
  cruiseRules,
  swayOffset,
  type Sway,
} from "../cruise-missile";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext, TerrainContact } from "../flight-context";

/**
 * One cruise missile in flight, in pixels a second, with its age in seconds for its exhaust. One of a
 * spiral also sways about the straight line it flies from `launchX`.
 */
export type Cruise = {
  sprite: Phaser.GameObjects.Image;
  hp: number;
  launchX: number;
  vx: number;
  vy: number;
  age: number;
  sway?: Sway;
};

/** Where `missile` is across the screen at its age. */
const cruiseX = ({ launchX, vx, age, sway }: Cruise) => launchX + vx * age + (sway ? swayOffset(sway, age) : 0);

/**
 * The cruise missiles in flight: launched by the curtains, they fly straight or sway, can be shot down and
 * locked like any enemy, and burst on the fighter, on the terrain or once shot enough.
 */
export class CruiseHandler implements EnemyHandler {
  missiles: Cruise[] = [];

  /** Starts a flight with none in the air. */
  reset() {
    for (const missile of this.missiles) missile.sprite.destroy();
    this.missiles = [];
  }

  /** Puts `sprite` in flight at (`vx`, `vy`) pixels a second, at full strength and open to locks. */
  launch(sprite: Phaser.GameObjects.Image, vx: number, vy: number, context: FlightContext, sway?: Sway) {
    const missile: Cruise = { sprite, hp: cruiseRules.hp, launchX: sprite.x, vx, vy, age: 0, sway };
    sprite.setPosition(cruiseX(missile), sprite.y);
    this.missiles.push(missile);
    context.addActor(sprite);
  }

  /** Flies each missile, and drops those shot down, burst on the terrain or gone from the playfield. */
  step(seconds: number, contact: TerrainContact, context: FlightContext) {
    for (const missile of this.missiles) {
      const { sprite } = missile;
      if (!sprite.visible) continue;
      missile.age += seconds;
      const to = { x: cruiseX(missile), y: sprite.y + missile.vy * seconds };
      context.moveEnemy(sprite, to, false, contact);
      if (sprite.visible && cruiseGone(sprite.x, sprite.y)) {
        sprite.setVisible(false);
        context.invalidateTarget(sprite);
      }
    }
    this.drop(
      this.missiles.filter((missile) => !missile.sprite.visible),
      context,
    );
  }

  /** Bursts every missile in flight with no score, as when the shield clears the enemy's fire. */
  clear(context: FlightContext) {
    for (const { sprite } of this.missiles) {
      if (!sprite.visible) continue;
      context.invalidateTarget(sprite);
      context.blast(sprite.x, sprite.y, "missile");
    }
    this.drop(this.missiles, context);
  }

  private drop(gone: readonly Cruise[], context: FlightContext) {
    if (!gone.length) return;
    context.removeActors(gone.map((missile) => missile.sprite));
    for (const missile of gone) {
      // A flash still showing would set a texture on the destroyed sprite when it ends.
      context.clearFlash(missile.sprite);
      missile.sprite.destroy();
    }
    this.missiles = this.missiles.filter((missile) => !gone.includes(missile));
  }

  hitArea() {
    return cruiseHit;
  }

  contactArea() {
    return cruiseContact;
  }

  owns(actor: Phaser.GameObjects.Image) {
    return this.missiles.some((missile) => missile.sprite === actor);
  }

  /** Flashes while it holds; at zero it bursts and scores. Ramming it bursts it too, since that deals far more. */
  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    const missile = this.missiles.find((candidate) => candidate.sprite === actor);
    if (!missile || !actor.visible) return;
    missile.hp = Math.max(0, missile.hp - damage);
    if (missile.hp > 0) {
      context.flashHull(actor, cruiseHull);
      return;
    }
    actor.setVisible(false);
    context.addScore(cruiseRules.score);
    context.invalidateTarget(actor);
    context.explode(actor.x, actor.y, "scout", "missile");
  }
}
