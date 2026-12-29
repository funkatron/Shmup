import type Phaser from "phaser";
import { defaultSpeeds, enemyWidths, hitHalfHeight, hitHalfWidth } from "../encounters";
import { coreArea, type EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import { valleyStart } from "../meridian";
import {
  stalkerFanAngles,
  stalkerFirstCooldown,
  stalkerMuzzleDrop,
  stalkerPosition,
  stalkerRules,
  stalkerStartScale,
  stalkerWaveSeconds,
} from "../stalker";

/** One stalker of the wave. It shrugs off hits until `ready`, when its approach is over. */
export type Stalker = { sprite: Phaser.GameObjects.Image; hp: number; cooldown: number; ready: boolean };

/** Points for downing one stalker. */
export const stalkerKillScore = 250;
/** Seconds before the Super Warden when the stalkers stand down. */
const standDownSeconds = 3;
/** A stalker fades in from this opacity as it climbs from the ground. */
const groundAlpha = 0.45;
/** Its shadow starts this far to its side and this far below it, and drops further as it climbs. */
const shadowSideOffset = 25;
const shadowDrop = 25;
const shadowClimbDrop = 30;
const shadowHeight = 12;

/** What the scene tells the stalkers each frame. */
export type StalkerFrame = {
  /** Seconds flown since the route began. */
  elapsed: number;
  /** Seconds left before the Super Warden. */
  untilBoss: number;
  /** Whether this pass's roster includes stalkers, asked only when a wave begins. */
  wave: () => boolean;
};

/** The stalker wave: its sprites, its clock, how stalkers climb, fire and join the targets, and how one takes a hit. */
export class StalkerHandler implements EnemyHandler {
  stalkers: Stalker[] = [];
  /** Seconds into the current wave; zero while the stalkers are standing down. */
  age = 0;
  /** Waves launched this flight; each wave rises from a different spot. */
  wave = 0;

  /** `speed` and `width` are the flight's tuned stalker speed and displayed width. */
  constructor(
    private readonly speed = defaultSpeeds.stalker,
    private readonly width: number = enemyWidths.stalker,
  ) {}

  /** Starts a flight with hidden stalkers, each sprite made by `makeSprite`. */
  reset(makeSprite: () => Phaser.GameObjects.Image) {
    this.age = this.wave = 0;
    this.stalkers = Array.from({ length: stalkerRules.count }, () => ({
      sprite: makeSprite(),
      hp: 0,
      cooldown: 0,
      ready: false,
    }));
  }

  /** A pass of the route begins: the next wave starts at once, unless one is still flying. */
  passBegins() {
    if (!this.stalkers.some((s) => s.sprite.visible)) this.age = 0;
  }

  /** Stands the stalkers down outside the Lower Valley, starts waves on their clock, then flies and fires them. */
  step(seconds: number, frame: StalkerFrame, context: FlightContext) {
    const sprites = this.stalkers.map((s) => s.sprite);
    if (frame.elapsed < valleyStart || frame.untilBoss <= standDownSeconds) {
      for (const s of this.stalkers) {
        s.sprite.setVisible(false);
        s.ready = false;
      }
      context.removeActors(sprites);
      this.age = 0;
      return;
    }
    const previous = this.age;
    this.age += seconds;
    if (previous === 0 || this.age >= stalkerWaveSeconds(this.speed)) {
      this.age = seconds;
      this.wave++;
      context.removeActors(sprites);
      // A wave the roster leaves out stays hidden: a stalker with no HP is skipped below.
      const flying = frame.wave();
      this.stalkers.forEach((s, i) => {
        s.hp = flying ? stalkerRules.hp : 0;
        s.cooldown = stalkerFirstCooldown(i);
        s.ready = false;
        context.invalidateTarget(s.sprite);
        context.clearFlash(s.sprite);
        s.sprite.setTexture("raider").setVisible(false);
      });
    }
    for (const [i, s] of this.stalkers.entries()) {
      const flown = stalkerPosition(this.age, i, this.wave, this.speed);
      const { z, exit, side, age } = flown;
      const { x, y } = context.fearPush(flown);
      if (age < 0 || age >= stalkerRules.duration || s.hp <= 0) {
        s.sprite.setVisible(false);
        continue;
      }
      const scale = stalkerStartScale + (1 - stalkerStartScale) * z;
      s.sprite
        .setVisible(true)
        .setPosition(x, y)
        .setScale((this.width / s.sprite.width) * scale)
        .setAlpha(groundAlpha + (1 - groundAlpha) * z);
      context.groundShadow(
        x + side * (1 - z) * shadowSideOffset,
        y + shadowDrop + z * shadowClimbDrop,
        this.width * scale,
        shadowHeight * scale,
      );
      if (age < stalkerRules.approach) continue;
      if (!s.ready) {
        s.ready = true;
        context.addActor(s.sprite);
      }
      s.cooldown -= seconds;
      if (s.cooldown <= 0 && x > 0 && x < 360 && exit === 0) {
        s.cooldown = stalkerRules.interval;
        if (context.holdsFire({ x, y })) continue;
        const aim = Math.atan2(context.ship.y - y, context.ship.x - x);
        for (const a of stalkerFanAngles(aim)) {
          context.enemyShot(
            x,
            y + stalkerMuzzleDrop,
            stalkerRules.shotSpeed * Math.cos(a),
            stalkerRules.shotSpeed * Math.sin(a),
          );
        }
        context.playIncoming();
      }
    }
  }

  hitArea() {
    return { halfWidth: hitHalfWidth("stalker", this.width), halfHeight: hitHalfHeight("stalker", this.width) };
  }

  /** Its core, once it has finished climbing. */
  contactArea(actor: Phaser.GameObjects.Image) {
    return this.stalkers.find((s) => s.sprite === actor)?.ready ? coreArea(this.hitArea()) : undefined;
  }

  owns(actor: Phaser.GameObjects.Image) {
    return this.stalkers.some((s) => s.sprite === actor);
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    const stalker = this.stalkers.find((s) => s.sprite === actor);
    if (!stalker?.ready) return;
    stalker.hp = Math.max(0, stalker.hp - damage);
    if (stalker.hp > 0) {
      context.flashHull(actor, "raider");
      return;
    }
    actor.setVisible(false);
    context.addScore(stalkerKillScore);
    context.invalidateTarget(actor);
    context.explode(actor.x, actor.y, "raider", "stalker");
  }
}
