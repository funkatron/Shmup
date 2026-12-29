import type Phaser from "phaser";
import { climbPose, climbRules, gathered, type ClimbPose } from "../cruise-climb";
import {
  cruiseContact,
  cruiseGone,
  cruiseHit,
  cruiseHull,
  cruisePlume,
  cruiseRules,
  spread,
  swayOffset,
  tubeRules,
  turnToward,
  type CruiseCourse,
  type Seek,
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
  seek?: Seek;
  /** Set until its dive begins, for one launched from a silo. */
  climb?: {
    from: { x: number; y: number };
    age: number;
    pose: ClimbPose;
    /** The sprite's scale, heading and depth once it dives. */
    scale: number;
    rotation: number;
    depth: number;
  };
  /** Whether it dived out of a climb, and so gathers speed at first. */
  gathers: boolean;
  /** The x of the launcher's tube it left, and its sprite's full scale, until it is in its lane. */
  leaving?: { fromX: number; scale: number };
};

/** Where `missile` is across the screen at its age. */
const cruiseX = ({ launchX, vx, age, sway }: Cruise) => launchX + vx * age + (sway ? swayOffset(sway, age) : 0);

/** How fast a climbing missile's smoke falls behind it, in pixels a second. */
const climbSmokeSpeed = 170;

/** What to draw a missile's exhaust with: its heading and age, and the exhaust's size. */
export function cruiseExhaust({ vx, vy, age, climb }: Cruise) {
  if (!climb) return { vx, vy, age, size: cruisePlume };
  const { size, length, noseUp } = climb.pose;
  return {
    vx: 0,
    vy: noseUp ? -climbSmokeSpeed : climbSmokeSpeed,
    age: noseUp ? climb.age : 0,
    size: {
      nozzle: cruisePlume.nozzle * size * length,
      flame: cruisePlume.flame * size * length,
      thickness: cruisePlume.thickness * size,
    },
  };
}

/**
 * The cruise missiles in flight: launched by the curtains, they climb out of a silo or leave a launcher, then
 * fly straight or sway, can be shot down and locked like any enemy, and burst on the fighter, on the terrain or once shot enough.
 */
export class CruiseHandler implements EnemyHandler {
  missiles: Cruise[] = [];

  /** Starts a flight with none in the air. */
  reset() {
    for (const missile of this.missiles) missile.sprite.destroy();
    this.missiles = [];
  }

  /** Puts `sprite` in flight at (`vx`, `vy`) pixels a second, at full strength and open to locks. */
  launch(
    sprite: Phaser.GameObjects.Image,
    vx: number,
    vy: number,
    context: FlightContext,
    { sway, silo, tube, seek, hp = cruiseRules.hp }: CruiseCourse = {},
    depth = sprite.depth,
  ) {
    const gathers = silo !== undefined;
    const missile: Cruise = { sprite, hp, launchX: sprite.x, vx, vy, age: 0, sway, seek, gathers };
    this.missiles.push(missile);
    if (silo) {
      const pose = climbPose(silo, cruiseX(missile), 0);
      missile.climb = { from: silo, age: 0, pose, scale: sprite.scaleX, rotation: sprite.rotation, depth };
      this.pose(missile);
      return;
    }
    sprite.setPosition(cruiseX(missile), sprite.y);
    if (tube) {
      missile.leaving = { fromX: tube.x, scale: sprite.scaleX };
      sprite.setPosition(tube.x, tube.y).setScale(sprite.scaleX * tubeRules.startSize);
    }
    context.addActor(sprite);
  }

  /** The missiles that can be hit and can strike: all but those still climbing. */
  diving() {
    return this.missiles.filter((missile) => !missile.climb);
  }

  /** Climbs for a step, and starts the dive once it is over the top. */
  private climb(missile: Cruise, seconds: number, context: FlightContext) {
    const { sprite, climb } = missile;
    if (!climb) return;
    climb.age += seconds;
    climb.pose = climbPose(climb.from, cruiseX(missile), climb.age);
    this.pose(missile);
    if (climb.age < climbRules.seconds) return;
    missile.climb = undefined;
    sprite.setScale(climb.scale).setRotation(climb.rotation).setDepth(climb.depth);
    context.addActor(sprite);
  }

  /** Where a missile is across the screen, growing it to full size while it spreads from its tube to its lane. */
  private leave(missile: Cruise) {
    const { sprite, leaving, age } = missile;
    const lane = cruiseX(missile);
    if (!leaving) return lane;
    const share = spread(age);
    sprite.setScale(leaving.scale * (tubeRules.startSize + (1 - tubeRules.startSize) * share));
    if (share === 1) missile.leaving = undefined;
    return leaving.fromX + (lane - leaving.fromX) * share;
  }

  private pose({ sprite, climb }: Cruise) {
    if (!climb) return;
    const { x, y, size, length, noseUp } = climb.pose;
    const width = climb.scale * size;
    sprite
      .setPosition(x, y)
      .setScale(width, width * length)
      .setRotation(noseUp ? 0 : Math.PI);
  }

  /** Flies each missile, and drops those shot down, burst on the terrain or gone from the playfield. */
  step(seconds: number, contact: TerrainContact, context: FlightContext) {
    for (const missile of this.missiles) {
      const { sprite } = missile;
      if (!sprite.visible) continue;
      if (missile.climb) {
        this.climb(missile, seconds, context);
        continue;
      }
      missile.age += seconds;
      const speed = missile.gathers ? gathered(missile.age) : 1;
      if (missile.seek && missile.age <= missile.seek.seconds) {
        Object.assign(missile, turnToward(missile, sprite, context.ship, missile.seek.turn * seconds));
        sprite.setRotation(Math.atan2(missile.vy, missile.vx) + Math.PI / 2);
      }
      // One that seeks has no lane to keep to.
      const x = missile.seek ? sprite.x + missile.vx * speed * seconds : this.leave(missile);
      const to = { x, y: sprite.y + missile.vy * speed * seconds };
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

  /** None while it spreads from a tube to its lane: only the lanes were warned of. */
  contactArea(actor?: Phaser.GameObjects.Image) {
    if (this.missiles.some(({ sprite, leaving }) => sprite === actor && leaving)) return undefined;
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
