import type Phaser from "phaser";
import { defaultSpeeds, enemyWidths, hitHalfHeight, hitHalfWidth } from "../encounters";
import { coreArea, type EnemyHandler } from "../enemy-handler";
import type { FlightContext, TerrainContact } from "../flight-context";
import { raiderEntrySeconds, raiderPosition, raiderRules, raiderShotAngles } from "../raider";

/** Points for downing the raider. */
export const raiderKillScore = 200;

/** What the scene tells the raider each route frame. */
export type RaiderFrame = {
  /** Whether this pass's roster includes the raider. It sends one, the first time the raider relaunches in the pass. */
  roster: boolean;
  /** The current wave's side, which a relaunched raider keeps for its whole pass. */
  mirrored: boolean;
  /** Where a move first meets the valley's terrain this frame. */
  contact: TerrainContact;
};

/** The raider's sprite and hit points. It flashes while it holds and is downed at zero. */
export class RaiderHandler implements EnemyHandler {
  /** Set by the scene when it creates the raider's sprite. */
  sprite!: Phaser.GameObjects.Image;
  hp = raiderRules.hp;
  /** Seconds into the current pass, and until the next fan may fire. */
  private age = 0;
  private cooldown = raiderRules.firstShot;
  /** Whether the route's current pass still has its raider to send: one raider a pass (issue #203). */
  private due = false;
  /** The side of the wave the current pass began with. */
  private mirror = false;
  /** Seconds one pass lasts before the raider relaunches. */
  private readonly lifetime: number;

  /** `speed` and `width` are the flight's tuned raider speed and displayed width. */
  constructor(
    private readonly speed = defaultSpeeds.raider,
    private readonly width: number = enemyWidths.raider,
  ) {
    this.lifetime = raiderRules.duration / speed;
  }

  /** Starts a flight at the beginning of a pass, at full strength. */
  reset() {
    this.hp = raiderRules.hp;
    this.age = 0;
    this.mirror = false;
    this.cooldown = raiderRules.firstShot;
    this.due = false;
  }

  /** A pass of the route begins: its raider sets out at once, or when the one still flying has left. */
  passBegins() {
    this.due = true;
    if (!this.sprite.visible) this.age = this.lifetime;
  }

  /** Advances the pass, relaunching fresh and unflashed when it ends, and flies the raider. Returns whether a raider set out. */
  step(seconds: number, frame: RaiderFrame, context: FlightContext) {
    let setOut = false;
    this.age += seconds;
    const relaunched = this.age >= this.lifetime;
    if (relaunched) {
      context.invalidateTarget(this.sprite);
      this.age -= this.lifetime;
      this.mirror = frame.mirrored;
      this.hp = raiderRules.hp;
      this.cooldown = raiderRules.firstShot;
      context.clearFlash(this.sprite);
      const sets = frame.roster && this.due;
      if (sets) this.due = false;
      setOut = sets;
      this.sprite.setTexture("raider").setVisible(sets);
    }
    const flown = raiderPosition(this.age * this.speed, this.mirror);
    context.moveEnemy(this.sprite, context.fearPush(flown), relaunched, frame.contact);
    return setOut;
  }

  /**
   * Counts down to the next fan and, while the route is `active` and the raider is on screen and
   * past its entry, fires one at the fighter.
   */
  fire(seconds: number, active: boolean, context: FlightContext) {
    this.cooldown -= seconds;
    if (!active || !this.sprite.visible || this.age < raiderEntrySeconds || this.cooldown > 0) return;
    this.cooldown += raiderRules.interval;
    if (context.holdsFire(this.sprite)) return;
    const aim = Math.atan2(context.ship.y - this.sprite.y, context.ship.x - this.sprite.x);
    context.playIncoming();
    for (const angle of raiderShotAngles(aim))
      context.enemyShot(
        this.sprite.x,
        this.sprite.y,
        raiderRules.shotSpeed * Math.cos(angle),
        raiderRules.shotSpeed * Math.sin(angle),
      );
  }

  hitArea() {
    return { halfWidth: hitHalfWidth("raider", this.width), halfHeight: hitHalfHeight("raider", this.width) };
  }

  contactArea() {
    return coreArea(this.hitArea());
  }

  owns(actor: Phaser.GameObjects.Image) {
    return actor === this.sprite;
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    if (!this.owns(actor)) return;
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp > 0) {
      context.flashHull(actor, "raider");
      return;
    }
    context.addScore(raiderKillScore);
    this.sprite.setVisible(false);
    context.invalidateTarget(actor);
    context.explode(this.sprite.x, this.sprite.y, "raider");
  }
}
