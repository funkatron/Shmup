import type Phaser from "phaser";
import { defaultSpeeds, enemyWidths, hitHalfHeight, hitHalfWidth } from "../encounters";
import { coreArea, type EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import {
  strikerFireFloor,
  strikerFirstCooldown,
  strikerLane,
  strikerLaunchDelay,
  strikerMuzzleDrop,
  strikerPosition,
  strikerRules,
  strikerWaveSeconds,
} from "../striker";

/** One striker of the squadron; its sprite stays hidden until its wave launches it. */
export type Striker = { sprite: Phaser.GameObjects.Image; hp: number; cooldown: number };

/** Points for downing one striker. */
export const strikerKillScore = 100;
/** How far a striker banks per playfield pixel it slides sideways in a frame, and the most it banks. */
const bankPerPixel = 0.055;
const maxBank = 0.55;

/** What the scene tells the squadron each frame. */
export type StrikerFrame = {
  /** Seconds left before the Super Warden; strikers hide once it arrives. */
  untilBoss: number;
  /** Whether this pass's roster includes the squadron, asked only when a wave launches. */
  squadron: () => boolean;
};

/** The striker squadron: its sprites, its launch clock, how it flies and fires, and how a striker takes a hit. */
export class StrikerHandler implements EnemyHandler {
  strikers: Striker[] = [];
  /** Seconds on the launch clock; each wave restarts it at the launch delay. */
  age = 0;
  /** Which way the current wave sweeps; it flips with every launch. */
  mirror = 1;

  /** `speed` and `width` are the flight's tuned striker speed and displayed width. */
  constructor(
    private readonly speed = defaultSpeeds.striker,
    private readonly width: number = enemyWidths.striker,
  ) {}

  /** Starts a flight with a hidden squadron, each sprite made by `makeSprite`. */
  reset(makeSprite: () => Phaser.GameObjects.Image) {
    this.age = 0;
    this.mirror = 1;
    this.strikers = Array.from({ length: strikerRules.count }, () => ({ sprite: makeSprite(), hp: 0, cooldown: 0 }));
  }

  /** A pass of the route begins: the launch clock starts again, unless a squadron is still flying. */
  passBegins() {
    if (!this.strikers.some((s) => s.sprite.visible)) this.age = 0;
  }

  /** Advances the launch clock, launches a wave when it is due, then flies and fires every visible striker. */
  step(seconds: number, frame: StrikerFrame, context: FlightContext) {
    if (frame.untilBoss <= 0) {
      for (const s of this.strikers) s.sprite.setVisible(false);
      return;
    }
    const previous = this.age;
    this.age += seconds;
    const launchAgain = strikerLaunchDelay + strikerWaveSeconds(this.speed);
    if ((previous < strikerLaunchDelay && this.age >= strikerLaunchDelay) || this.age >= launchAgain) {
      this.launch(frame.squadron(), context);
    }
    const age = (this.age - strikerLaunchDelay) * this.speed;
    if (age < 0) return;
    for (const [i, s] of this.strikers.entries()) {
      if (!s.sprite.visible) continue;
      if (age >= strikerRules.duration) {
        s.sprite.setVisible(false);
        context.invalidateTarget(s.sprite);
        continue;
      }
      const flown = strikerPosition(age, strikerLane(i), this.mirror);
      const { entry, exit } = flown;
      const { x, y } = context.fearPush(flown);
      const bank = Math.max(-maxBank, Math.min(maxBank, (x - s.sprite.x) * bankPerPixel));
      s.sprite.setRotation(bank).setPosition(x, y);
      s.cooldown -= seconds;
      if (s.cooldown <= 0 && entry >= 1 && x > 0 && x < 360 && y > 0 && y < strikerFireFloor && exit === 0) {
        s.cooldown = strikerRules.interval;
        if (context.holdsFire({ x, y })) continue;
        const aim = Math.atan2(context.ship.y - y, context.ship.x - x);
        context.enemyShot(
          x,
          y + strikerMuzzleDrop,
          strikerRules.shotSpeed * Math.cos(aim),
          strikerRules.shotSpeed * Math.sin(aim),
        );
        context.playIncoming();
      }
    }
  }

  private launch(visible: boolean, context: FlightContext) {
    this.age = strikerLaunchDelay;
    this.mirror *= -1;
    this.strikers.forEach((s, i) => {
      s.hp = strikerRules.hp;
      s.cooldown = strikerFirstCooldown(i);
      context.invalidateTarget(s.sprite);
      context.clearFlash(s.sprite);
      s.sprite.setTexture("raider").setPosition(180, -100).setVisible(visible);
      s.sprite.setScale(this.width / s.sprite.width);
    });
  }

  hitArea() {
    return { halfWidth: hitHalfWidth("striker", this.width), halfHeight: hitHalfHeight("striker", this.width) };
  }

  contactArea() {
    return coreArea(this.hitArea());
  }

  owns(actor: Phaser.GameObjects.Image) {
    return this.strikers.some((s) => s.sprite === actor);
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    const striker = this.strikers.find((s) => s.sprite === actor);
    if (!striker) return;
    striker.hp = Math.max(0, striker.hp - damage);
    if (striker.hp > 0) {
      context.flashHull(actor, "raider");
      return;
    }
    actor.setVisible(false);
    context.addScore(strikerKillScore);
    context.invalidateTarget(actor);
    context.explode(actor.x, actor.y, "raider", "striker");
  }
}
