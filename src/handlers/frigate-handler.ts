import type Phaser from "phaser";
import { defaultSpeeds, enemyWidths, hitHalfHeight, hitHalfWidth } from "../encounters";
import { coreArea, type EnemyHandler } from "../enemy-handler";
import type { FlightContext, TerrainContact } from "../flight-context";
import {
  frigateFlareSeconds,
  frigateLauncherDrop,
  frigateLauncherOffsets,
  frigatePosition,
  frigateReadyToFire,
  frigateRules,
  frigateSalvoAngles,
} from "../frigate";

/** Points for downing the frigate. */
export const frigateKillScore = 400;
/** A launcher's flame while its salvo ignites: an orange tongue with a pale core. */
const launcherFlame = { colour: 0xffa43a, alpha: 0.8, halfWidth: 3, height: 12 };
const launcherCore = { colour: 0xfff4bf, radius: 2 };

/** What the scene tells the frigate each frame. */
export type FrigateFrame = {
  /** True on the route beat when a frigate may arrive; one already flying ignores it. */
  arrives: boolean;
  /** The current wave's side, which a new frigate keeps for its whole flight. */
  mirrored: boolean;
  /** Where a move first meets the valley's terrain this frame. */
  contact: TerrainContact;
};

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
  /** Seconds since the frigate arrived, and until its next salvo may ignite. */
  private age = 0;
  private cooldown = frigateRules.firstSalvo;
  /** The heading toward the fighter when the igniting salvo was aimed. */
  private aim = 0;
  /** The side of the wave the frigate arrived with. */
  private mirror = false;
  /** Seconds the frigate stays before it leaves. */
  private readonly lifetime: number;

  /** `speed` and `width` are the flight's tuned frigate speed and displayed width. */
  constructor(
    private readonly speed = defaultSpeeds.frigate,
    private readonly width: number = enemyWidths.frigate,
  ) {
    this.lifetime = frigateRules.duration / speed;
  }

  /** Starts a flight with no frigate encounter under way. */
  reset() {
    this.hp = frigateRules.hp;
    this.age = 0;
    this.cooldown = frigateRules.firstSalvo;
    this.ignition = 0;
    this.encounter = false;
  }

  /** Ends an encounter whose time has run out, starts one when the route calls it, then flies and fires. */
  step(seconds: number, frame: FrigateFrame, context: FlightContext) {
    if (this.encounter) {
      this.age += seconds;
      if (this.age >= this.lifetime) {
        context.invalidateTarget(this.sprite);
        this.encounter = false;
        this.ignition = 0;
        this.sprite.setVisible(false);
      }
    }
    const arriving = frame.arrives && !this.encounter;
    if (arriving) {
      context.invalidateTarget(this.sprite);
      this.hp = frigateRules.hp;
      this.age = 0;
      this.cooldown = frigateRules.firstSalvo;
      this.ignition = 0;
      this.mirror = frame.mirrored;
      this.encounter = true;
      context.clearFlash(this.sprite);
      this.sprite.setTexture("frigate").setVisible(true);
    }
    if (!this.encounter) return;
    context.moveEnemy(
      this.sprite,
      context.fearPush(frigatePosition(this.age * this.speed, this.mirror)),
      arriving,
      frame.contact,
    );
    if (this.sprite.visible) this.salvo(seconds, context);
    else this.ignition = 0;
  }

  /** Launches an ignited salvo, aims and ignites the next when it is due, and draws the launch flames. */
  private salvo(seconds: number, context: FlightContext) {
    this.cooldown -= seconds;
    if (this.ignition > 0) {
      this.ignition -= seconds;
      if (this.ignition <= 0) {
        context.playIncoming();
        const offsets = frigateLauncherOffsets();
        frigateSalvoAngles(this.aim).forEach((heading, i) => {
          const speed = frigateRules.missileSpeed;
          context.enemyMissile(
            this.sprite.x + offsets[i],
            this.sprite.y + frigateLauncherDrop,
            speed * Math.cos(heading),
            speed * Math.sin(heading),
            heading + Math.PI / 2,
          );
        });
      }
    }
    if (this.cooldown <= 0 && frigateReadyToFire(this.age)) {
      this.cooldown += frigateRules.interval;
      // Near a feared Warden it skips this salvo; one already igniting still launches.
      if (!context.holdsFire(this.sprite)) {
        this.ignition = frigateFlareSeconds();
        this.aim = Math.atan2(context.ship.y - this.sprite.y, context.ship.x - this.sprite.x);
      }
    }
    if (this.ignition > 0) {
      const ink = context.stageInk;
      for (const offset of frigateLauncherOffsets()) {
        const x = this.sprite.x + offset;
        const y = this.sprite.y + frigateLauncherDrop;
        ink.fillStyle(launcherFlame.colour, launcherFlame.alpha);
        ink.fillTriangle(x - launcherFlame.halfWidth, y, x + launcherFlame.halfWidth, y, x, y - launcherFlame.height);
        ink.fillStyle(launcherCore.colour, 1);
        ink.fillCircle(x, y, launcherCore.radius);
      }
    }
  }

  hitArea() {
    return { halfWidth: hitHalfWidth("frigate", this.width), halfHeight: hitHalfHeight("frigate", this.width) };
  }

  contactArea() {
    return coreArea(this.hitArea());
  }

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
      // Shot down, its encounter is over: the next one called for need not wait out this one's time.
      this.encounter = false;
    }
    context.addScore(frigateKillScore);
    this.sprite.setVisible(false);
    context.invalidateTarget(actor);
    context.explode(this.sprite.x, this.sprite.y, "raider", "frigate");
  }
}
