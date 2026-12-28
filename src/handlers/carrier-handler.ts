import type Phaser from "phaser";
import { carrierRules, carrierX } from "../carrier";
import { defaultSpeeds, enemyWidths, hitHalfHeight, hitHalfWidth } from "../encounters";
import { coreArea, type EnemyHandler } from "../enemy-handler";
import type { FlightContext, TerrainContact } from "../flight-context";
import { playfieldWidth } from "../resolution";

/** Points for downing the carrier. */
export const carrierKillScore = 500;

/** What the scene tells the carrier each route frame. */
export type CarrierFrame = {
  /** True on the frame a new wave begins, when the carrier starts its pass afresh. */
  newWave: boolean;
  /** Seconds into the current wave. */
  waveTime: number;
  /** Whether this pass's roster includes the carrier, which decides if a new wave's carrier shows. */
  roster: boolean;
  /** Whether this wave crosses from the other side. */
  mirrored: boolean;
  /** Where a move first meets the valley's terrain this frame. */
  contact: TerrainContact;
};

/**
 * The carrier's sprite and hit points. It flashes while it holds; downing it drops the next
 * power-up chip where it fell.
 */
export class CarrierHandler implements EnemyHandler {
  /** Set by the scene when it creates the carrier's sprite. */
  sprite!: Phaser.GameObjects.Image;
  hp = carrierRules.hp;

  /**
   * `speed` and `width` are the flight's tuned carrier speed and displayed width. `lift` raises its
   * crossing line by that many pixels, so a second carrier crosses clear of the first.
   */
  constructor(
    private readonly speed = defaultSpeeds.carrier,
    private readonly width: number = enemyWidths.carrier,
    private readonly lift = 0,
  ) {}

  /** Starts a flight with the carrier at full strength. */
  reset() {
    this.hp = carrierRules.hp;
  }

  /** Starts a new wave's carrier fresh and unflashed, then flies it across on the wave clock. */
  step(frame: CarrierFrame, context: FlightContext) {
    if (frame.newWave) {
      context.invalidateTarget(this.sprite);
      this.hp = carrierRules.hp;
      context.clearFlash(this.sprite);
      this.sprite.setTexture("carrier").setVisible(frame.roster);
    }
    const x = carrierX(frame.waveTime * this.speed, this.width);
    context.moveEnemy(
      this.sprite,
      // Its crossing line, not its drawn height, which a feared Warden may have pushed away.
      context.fearPush({ x: frame.mirrored ? playfieldWidth - x : x, y: carrierRules.height - this.lift }),
      frame.newWave,
      frame.contact,
    );
  }

  hitArea() {
    return { halfWidth: hitHalfWidth("carrier", this.width), halfHeight: hitHalfHeight("carrier", this.width) };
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
      context.flashHull(actor, "carrier");
      return;
    }
    context.addScore(carrierKillScore);
    this.sprite.setVisible(false);
    context.invalidateTarget(actor);
    context.explode(this.sprite.x, this.sprite.y, "carrier");
    context.dropChip(this.sprite.x, this.sprite.y);
  }
}
