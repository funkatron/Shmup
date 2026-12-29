import type Phaser from "phaser";
import { coreArea, type EnemyHandler } from "../enemy-handler";
import { defaultSpeeds, enemyWidths, hitHalfHeight, hitHalfWidth, type ScoutSet } from "../encounters";
import type { FlightContext, TerrainContact } from "../flight-context";
import type { ReinforcementSet } from "../reinforcements";
import { playfieldWidth } from "../resolution";
import { scoutFanAngles, scoutOnScreen, scoutPosition, scoutProgress, scoutRules, type ScoutCourse } from "../scout";

/** One scout of a flight set. `down` keeps it out of the sky until the next wave. */
export type Scout = {
  set: ScoutSet | ReinforcementSet;
  entry: number;
  fromRight: boolean;
  leader: boolean;
  altitude: number;
  sprite: Phaser.GameObjects.Image;
  down: boolean;
};

/** Points for downing one scout. */
export const scoutKillScore = 100;

/** What the scene tells the scouts each route frame. */
export type ScoutFrame = {
  /** True on the frame a new wave begins: every scout may fly again. */
  newWave: boolean;
  /** Seconds into the current wave, this frame and last frame. */
  waveTime: number;
  lastWaveTime: number;
  /** The flight set this pass's roster sends, if any. */
  roster: ScoutSet | ReinforcementSet | "none";
  /** Whether this wave flies its course reflected. */
  mirrored: boolean;
  /** The current section's scout course. */
  course: ScoutCourse;
  /** Where a move first meets the valley's terrain this frame. */
  contact: TerrainContact;
};

/** Every scout flight set's sprites, and how a scout takes a hit: any hit downs it. */
export class ScoutHandler implements EnemyHandler {
  scouts: Scout[] = [];

  /** `speed` and `width` are the flight's tuned scout speed and displayed width. */
  constructor(
    private readonly speed = defaultSpeeds.scout,
    private readonly width: number = enemyWidths.scout,
  ) {}

  /**
   * Starts a new wave's scouts afresh, then flies each scout of the rostered set that has entered
   * and not yet left, marking one downed by the terrain. Each formation's leader fires one fan.
   */
  step(frame: ScoutFrame, context: FlightContext) {
    if (frame.newWave)
      for (const scout of this.scouts) {
        context.invalidateTarget(scout.sprite);
        scout.down = false;
      }
    for (const scout of this.scouts) this.fly(scout, frame, context);
  }

  private fly(scout: Scout, frame: ScoutFrame, context: FlightContext) {
    const { set, sprite, down, entry, fromRight, altitude, leader } = scout;
    const entering = frame.newWave || !sprite.visible;
    const age = frame.waveTime - entry;
    const progress = scoutProgress(age * this.speed, fromRight);
    sprite.setVisible(set === frame.roster && !down && age >= 0 && scoutOnScreen(progress));
    if (!sprite.visible) return;
    sprite.setFlipX(fromRight !== frame.mirrored);
    const { x, y } = scoutPosition(progress, fromRight, frame.course, altitude);
    const flown = { x: frame.mirrored ? playfieldWidth - x : x, y };
    context.moveEnemy(sprite, context.fearPush(flown), entering, frame.contact);
    if (!sprite.visible) {
      scout.down = true;
      return;
    }
    // One fan per formation. A close pass gives the fighter room to escape.
    const ship = context.ship;
    if (
      leader &&
      age >= scoutRules.fanDelay &&
      frame.lastWaveTime < entry + scoutRules.fanDelay &&
      Math.hypot(sprite.x - ship.x, sprite.y - ship.y) >= scoutRules.safe &&
      !context.holdsFire(sprite)
    ) {
      const aim = Math.atan2(ship.y - sprite.y, ship.x - sprite.x);
      const angles = scoutFanAngles(aim);
      if (angles.length > 0) context.playIncoming();
      for (const angle of angles)
        context.enemyShot(
          sprite.x,
          sprite.y,
          scoutRules.shotSpeed * Math.cos(angle),
          scoutRules.shotSpeed * Math.sin(angle),
        );
    }
  }

  hitArea() {
    return { halfWidth: hitHalfWidth("scout", this.width), halfHeight: hitHalfHeight("scout", this.width) };
  }

  contactArea() {
    return coreArea(this.hitArea());
  }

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
