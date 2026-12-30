import type Phaser from "phaser";
import { lockBracketsAround, type EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import { climbRules } from "../cruise-climb";
import {
  drawFlak,
  drawGunboat,
  drawSam,
  drawTank,
  drawTrainCar,
  liveryOf,
  type Livery,
  type GroundInk,
  type GroundPose,
  type GunPose,
} from "../ground-art";
import { gunCharge, gunRecoil, newGroundGun, stepGroundGun, type GroundGun } from "../ground-gun";
import { flakBase, groundKinds, gunboatWeave, trainBonus } from "../ground-kinds";
import { groundDrive, groundEntries, groundEntryY, groundTruce, type GroundEntry } from "../ground-script";
import { streetCamera, streetHeading, streetPlace, streetScale, type StreetPlace } from "../ground-unit";
import { hitFlashRules } from "../hit-flash";
import { routeSection } from "../meridian";
import { pacingRules } from "../pacing";
import { playfieldHeight, playfieldWidth } from "../resolution";
import { newSam, samMissile, samRack, stepSam, type SamState } from "../sam";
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
  gun?: GroundGun;
  sam?: SamState;
  age: number;
  /** Its paint (src/ground-art.ts). */
  livery: Livery;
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

/** How high above its base a unit's middle is, for what shots must hit. */
const bodyHeight = 8;
/** Where a raised rack's mouths are: behind the vehicle's middle, and high above the street. */
const rackMouth = { behind: 3, apart: 2.2, height: 29 };
/** A SAM's dive starts at least this far inside the playfield's sides. */
const diveMargin = 16;

function launchSam({ spent }: SamState, place: StreetPlace, context: FlightContext) {
  const side = spent % 2 ? -rackMouth.apart : rackMouth.apart;
  const mouth = streetCamera(context.ship.x)(place.x + side, place.y - rackMouth.behind, rackMouth.height);
  const x = Math.max(diveMargin, Math.min(playfieldWidth - diveMargin, mouth.x));
  context.cruiseMissile(x, climbRules.diveY, 0, samMissile.speed, { ...samMissile.course, silo: mouth });
  context.playIncoming();
}

export type DrawnUnit = Omit<GroundUnit, "sprite" | "targeted">;
/** Draws one unit; the enemy behavior tool shows it with the same picture. */
export function drawUnit(ink: GroundInk, unit: DrawnUnit, place: StreetPlace, elapsed: number, shipX: number) {
  const { kind } = unit.entry;
  const { gun: mount } = groundKinds[kind];
  const alive = unit.hp > 0;
  const pose: GroundPose = {
    ...place,
    heading: downStreet,
    project: streetCamera(shipX),
    scale: streetScale(place.y, unit.base),
    hit: unit.sinceHit < hitFlashRules.litSeconds,
    wrecked: !alive,
    livery: unit.livery,
  };
  const gun: GunPose = { aim: downStreet, charge: 0, recoil: 0 };
  if (mount && unit.gun) {
    gun.aim = streetHeading(place, unit.base + mount.height, unit.gun.angle, shipX);
    gun.charge = alive ? gunCharge(unit.gun, mount.rules) : 0;
    gun.recoil = gunRecoil(unit.gun);
  }
  // Dishes, radars and stacks stop with the unit.
  const time = alive ? elapsed : 0;
  if (kind === "flak") return drawFlak(ink, pose, unit.base, gun, time);
  if (kind === "tank") return drawTank(ink, pose, gun, unit.roll);
  if (kind === "sam") {
    const sam = unit.sam ?? newSam();
    return drawSam(ink, pose, { rack: samRack(sam), spent: sam.spent, roll: unit.roll, time });
  }
  if (kind === "gunboat") {
    // Its bow swings with the weave.
    const swing = gunboatWeave.reach * gunboatWeave.rate * Math.cos(unit.age * gunboatWeave.rate);
    return drawGunboat(ink, { ...pose, heading: downStreet - Math.atan2(swing, bowSwing) }, gun, time);
  }
  drawTrainCar(ink, pose, kind, gun, time);
}
/** The speed a gunboat's bow is turned as if it made through the water, in world units a second. */
const bowSwing = 45;

/**
 * The enemies on the street (src/ground-script.ts). They scroll with it, aim and fire like the valley's roof
 * guns, and never touch the fighter. What is destroyed rides on as a wreck.
 */
export class GroundHandler implements EnemyHandler {
  units: GroundUnit[] = [];
  /** The cars destroyed of each train, by when it appeared. */
  private wreckedCars = new Map<number, number>();

  /** `makeActor` makes a sprite that is not drawn, for shots and locks to find. */
  constructor(
    private readonly makeActor: () => Phaser.GameObjects.Image,
    private readonly entries: readonly GroundEntry[] = groundEntries,
  ) {}

  /** Starts a flight with an empty street. The scene has already destroyed the last one's sprites. */
  reset() {
    this.units = [];
    this.wreckedCars.clear();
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
      y: groundEntryY - (entry.behind ?? 0),
      age: 0,
      livery: liveryOf(
        entry.kind,
        this.entries.filter((other) => other.kind === entry.kind && other.time < entry.time).length,
      ),
      roll: 0,
      gun: gun && newGroundGun(gun.rules),
      sam: entry.kind === "sam" ? newSam() : undefined,
      sinceHit: Infinity,
      targeted: false,
    });
  }

  private stepUnit(unit: GroundUnit, seconds: number, elapsed: number, truce: boolean, context: FlightContext) {
    const { kind, train } = unit.entry;
    const stopped = unit.sam !== undefined && unit.sam.phase !== "drive";
    // A wreck stays where it burnt, but a wrecked car is still coupled to its train.
    const drive = (unit.hp > 0 && !stopped) || train !== undefined ? groundDrive[kind] : 0;
    unit.y += (cityScrollSpeed + drive) * seconds;
    unit.roll += drive * seconds;
    unit.age += unit.hp > 0 ? seconds : 0;
    unit.sinceHit += seconds;
    const place = this.placeOf(unit, elapsed);
    const at = streetCamera(context.ship.x)(place.x, place.y, unit.base + bodyHeight);
    unit.sprite.setPosition(at.x, at.y);
    if (unit.hp <= 0) return;
    if (!unit.targeted && at.y > 0) {
      unit.targeted = true;
      unit.sprite.setVisible(true);
      context.addActor(unit.sprite);
    }
    this.fire(unit, seconds, place, truce, context);
    if (unit.sam && stepSam(unit.sam, seconds, at.y, truce) && !context.holdsFire(at))
      launchSam(unit.sam, place, context);
  }

  private placeOf(unit: GroundUnit, elapsed: number): StreetPlace {
    const weave = unit.entry.kind === "gunboat" ? gunboatWeave.reach * Math.sin(unit.age * gunboatWeave.rate) : 0;
    return streetPlace(unit.entry.x + weave, unit.y, elapsed);
  }

  private fire(unit: GroundUnit, seconds: number, place: StreetPlace, truce: boolean, context: FlightContext) {
    const { gun: mount } = groundKinds[unit.entry.kind];
    if (!mount || !unit.gun) return;
    const height = unit.base + mount.height;
    const at = streetCamera(context.ship.x)(place.x, place.y + mount.forward, height);
    const rules = { ...mount.rules, interval: mount.rules.interval / pacingRules.groundRate };
    const { charging, fan } = stepGroundGun(
      unit.gun,
      at,
      seconds,
      context.ship,
      rules,
      truce || at.x < 0 || at.x > playfieldWidth,
    );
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
    const reach = mount.muzzle * streetScale(place.y, height);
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
    for (const unit of this.units) drawUnit(ink, unit, this.placeOf(unit, elapsed), elapsed, shipX);
  }

  /** Counts a car of the train that appeared at `train`, returning whether it was the last: none got away. */
  private wreckCar(train: number) {
    const wrecked = (this.wreckedCars.get(train) ?? 0) + 1;
    this.wreckedCars.set(train, wrecked);
    return wrecked === this.entries.filter((entry) => entry.train === train).length;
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

  lockBrackets(actor: Phaser.GameObjects.Image) {
    return lockBracketsAround(this.hitArea(actor));
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    const unit = this.unitOf(actor);
    if (!unit || unit.hp <= 0) return;
    const { score, blast, large } = groundKinds[unit.entry.kind];
    unit.hp = Math.max(0, unit.hp - damage);
    if (unit.hp > 0) {
      if (unit.sinceHit >= hitFlashRules.everySeconds) unit.sinceHit = 0;
      context.playEnemyHit(large ? "large" : "small");
      return;
    }
    const { x, y } = unit.sprite;
    this.untarget(unit, context);
    const { train } = unit.entry;
    const lastCar = train !== undefined && this.wreckCar(train);
    context.addScore(lastCar ? score + trainBonus : score);
    context.explode(x, y, large ? "carrier" : "raider", blast);
  }
}
