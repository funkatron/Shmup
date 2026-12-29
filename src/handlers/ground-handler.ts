import type Phaser from "phaser";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import { drawFlak, drawTank, type GroundInk, type GroundPose, type GunPose } from "../ground-art";
import { gunCharge, gunRecoil, newGroundGun, stepGroundGun, type GroundGun } from "../ground-gun";
import { flakBase, groundKinds } from "../ground-kinds";
import { groundDrive, groundEntries, groundEntryY, groundTruce, type GroundEntry } from "../ground-script";
import { streetCamera, streetHeading, streetPlace, streetScale, type StreetPlace } from "../ground-unit";
import { hitFlashRules } from "../hit-flash";
import { routeSection } from "../meridian";
import { pacingRules } from "../pacing";
import { playfieldHeight } from "../resolution";
import { cityScrollSpeed } from "../scenery";

/** One ground enemy: its script line, how far down the street it is, and its gun. */
export type GroundUnit = {
  entry: GroundEntry;
  /** Its sprite is never seen: it is what shots, locks and drones find. */
  sprite: Phaser.GameObjects.Image;
  hp: number;
  /** How high above the street it stands. */
  base: number;
  /** World units down the street, and driven along it. */
  y: number;
  roll: number;
  gun: GroundGun;
  sinceHit: number;
  /** Whether it is a target yet: it is once its middle is on the screen. */
  targeted: boolean;
};

/** What the scene tells the ground enemies each step. */
export type GroundFrame = {
  elapsed: number;
  previousElapsed: number;
  /** Whether guns may still start to fire. */ active: boolean;
};

const aimLine = { width: 1, colour: 0xff9850, alpha: 0.45, length: 500 };
/** A unit is gone once its middle is this far below the playfield. */
const exitMargin = 40;
/** The way a unit drives: down the street, toward the pilot. */
const downStreet = Math.PI / 2;

/**
 * The enemies on the street (src/ground-script.ts). They scroll with it, aim and fire like the valley's roof
 * guns, and never touch the fighter. What is destroyed rides on as a wreck.
 */
export class GroundHandler implements EnemyHandler {
  units: GroundUnit[] = [];

  /** `makeActor` makes a sprite that is not drawn, for shots and locks to find. */
  constructor(
    private readonly makeActor: () => Phaser.GameObjects.Image,
    private readonly entries: readonly GroundEntry[] = groundEntries,
  ) {}

  /** Starts a flight with an empty street. The scene has already destroyed the last one's sprites. */
  reset() {
    this.units = [];
  }

  step(seconds: number, frame: GroundFrame, context: FlightContext) {
    for (const entry of this.entries)
      if (entry.time > frame.previousElapsed && entry.time <= frame.elapsed) this.add(entry);
    const truce = !frame.active || groundTruce(frame.elapsed);
    for (const unit of this.units) this.stepUnit(unit, seconds, frame.elapsed, truce, context);
    const gone = this.units.filter((unit) => unit.sprite.y > playfieldHeight + exitMargin);
    if (!gone.length) return;
    for (const unit of gone) {
      this.untarget(unit, context);
      unit.sprite.destroy();
    }
    this.units = this.units.filter((unit) => !gone.includes(unit));
  }

  private add(entry: GroundEntry) {
    const { hp, gun } = groundKinds[entry.kind];
    this.units.push({
      entry,
      sprite: this.makeActor().setVisible(false),
      hp: hp * pacingRules.groundHp,
      base: entry.kind === "flak" ? flakBase[routeSection(entry.time).id] : 0,
      y: groundEntryY,
      roll: 0,
      gun: newGroundGun(gun),
      sinceHit: Infinity,
      targeted: false,
    });
  }

  private stepUnit(unit: GroundUnit, seconds: number, elapsed: number, truce: boolean, context: FlightContext) {
    const drive = unit.hp > 0 ? groundDrive[unit.entry.kind] : 0;
    unit.y += (cityScrollSpeed + drive) * seconds;
    unit.roll += drive * seconds;
    unit.sinceHit += seconds;
    const place = streetPlace(unit.entry.x, unit.y, elapsed);
    const height = unit.base + groundKinds[unit.entry.kind].gunHeight;
    const at = streetCamera(context.ship.x)(place.x, place.y, height);
    unit.sprite.setPosition(at.x, at.y);
    if (unit.hp <= 0) return;
    if (!unit.targeted && at.y > 0) {
      unit.targeted = true;
      unit.sprite.setVisible(true);
      context.addActor(unit.sprite);
    }
    this.fire(unit, seconds, place, at, truce, context);
  }

  private fire(
    unit: GroundUnit,
    seconds: number,
    place: StreetPlace,
    at: { x: number; y: number },
    truce: boolean,
    context: FlightContext,
  ) {
    const { gun: shipped, muzzle, gunHeight } = groundKinds[unit.entry.kind];
    const rules = { ...shipped, interval: shipped.interval / pacingRules.groundRate };
    const { charging, fan } = stepGroundGun(unit.gun, at, seconds, context.ship, rules, truce);
    if (charging)
      context.stageInk
        .lineStyle(aimLine.width, aimLine.colour, aimLine.alpha)
        .lineBetween(
          at.x,
          at.y,
          at.x + aimLine.length * Math.cos(unit.gun.angle),
          at.y + aimLine.length * Math.sin(unit.gun.angle),
        );
    if (!fan || context.holdsFire(at)) return;
    const reach = muzzle * streetScale(place.y, unit.base + gunHeight);
    for (const angle of fan)
      context.enemyShot(
        at.x + reach * Math.cos(unit.gun.angle),
        at.y + reach * Math.sin(unit.gun.angle),
        rules.shotSpeed * Math.cos(angle),
        rules.shotSpeed * Math.sin(angle),
      );
    context.playIncoming();
  }

  /** Draws every unit and wreck, `elapsed` seconds into the route with the fighter at `shipX`. */
  draw(ink: GroundInk, elapsed: number, shipX: number) {
    for (const unit of this.units) {
      const { kind, x } = unit.entry;
      const place = streetPlace(x, unit.y, elapsed);
      const rules = groundKinds[kind];
      const height = unit.base + rules.gunHeight;
      const pose: GroundPose = {
        ...place,
        heading: downStreet,
        project: streetCamera(shipX),
        scale: streetScale(place.y, unit.base),
        hit: unit.sinceHit < hitFlashRules.litSeconds,
        wrecked: unit.hp <= 0,
      };
      const gun: GunPose = {
        aim: streetHeading(place, height, unit.gun.angle, shipX),
        charge: unit.hp > 0 ? gunCharge(unit.gun, rules.gun) : 0,
        recoil: gunRecoil(unit.gun),
      };
      if (kind === "flak") drawFlak(ink, pose, unit.base, gun, unit.hp > 0 ? elapsed : 0);
      else drawTank(ink, pose, gun, unit.roll);
    }
  }

  private untarget(unit: GroundUnit, context: FlightContext) {
    if (!unit.targeted) return;
    unit.targeted = false;
    unit.sprite.setVisible(false);
    context.removeActors([unit.sprite]);
    context.invalidateTarget(unit.sprite);
  }

  private unitOf(actor: Phaser.GameObjects.Image) {
    return this.units.find((unit) => unit.sprite === actor);
  }

  owns(actor: Phaser.GameObjects.Image) {
    return this.unitOf(actor) !== undefined;
  }

  hitArea(actor: Phaser.GameObjects.Image) {
    const unit = this.unitOf(actor);
    if (!unit) return { halfWidth: 0, halfHeight: 0 };
    const { hit } = groundKinds[unit.entry.kind];
    const scale = streetScale(unit.y, unit.base);
    return { halfWidth: hit.halfWidth * scale, halfHeight: hit.halfHeight * scale };
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    const unit = this.unitOf(actor);
    if (!unit || unit.hp <= 0) return;
    unit.hp = Math.max(0, unit.hp - damage);
    if (unit.hp > 0) {
      if (unit.sinceHit >= hitFlashRules.everySeconds) unit.sinceHit = 0;
      context.playEnemyHit("small");
      return;
    }
    const { x, y } = unit.sprite;
    this.untarget(unit, context);
    context.addScore(groundKinds[unit.entry.kind].score);
    context.explode(x, y, "raider", unit.entry.kind);
  }
}
