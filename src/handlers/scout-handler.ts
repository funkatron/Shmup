import type Phaser from "phaser";
import { coreArea, type EnemyHandler } from "../enemy-handler";
import { defaultSpeeds, enemyWidths, hitHalfHeight, hitHalfWidth, type ScoutSet } from "../encounters";
import type { FlightContext, TerrainContact } from "../flight-context";
import type { ReinforcementSet } from "../reinforcements";
import { playfieldWidth } from "../resolution";
import { scoutPathPlace, stationDiveTime, type ScoutPath, type ScoutSlot } from "../scout-paths";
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
  /** How it moves and its place in its flight; left out, it crosses the screen (src/scout-paths.ts). */
  path?: ScoutPath;
  slot?: ScoutSlot;
  /** Where across the screen its dive from station is aimed, set as it leaves its place. */
  target?: number;
  /** Its sprite's full size, kept while a spiral draws it smaller. */
  fullScale?: number;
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

type Aloft = { age: number; before: number; mirrored: boolean; course: ScoutCourse; fresh: boolean };

/** Every scout flight set's sprites, and how a scout takes a hit: any hit downs it. */
export class ScoutHandler implements EnemyHandler {
  scouts: Scout[] = [];

  /** `speed` and `width` are the flight's tuned scout speed and displayed width. */
  constructor(
    private readonly speed = defaultSpeeds.scout,
    private readonly width: number = enemyWidths.scout,
  ) {}

  /** Each set in the air: seconds since it set out, and the side and course it set out with. */
  private aloft = new Map<Scout["set"], Aloft>();

  /** Forgets every flight in the air, for a new game. */
  reset() {
    this.aloft.clear();
  }

  /**
   * Starts the rostered set afresh on a new wave, then flies every set in the air. A set flies its flights out
   * on its own clock, so a pass that sends another set does not take the last one's scouts off the screen.
   */
  step(frame: ScoutFrame, context: FlightContext) {
    const seconds = frame.newWave ? frame.waveTime : frame.waveTime - frame.lastWaveTime;
    for (const flight of this.aloft.values()) {
      flight.before = flight.age;
      flight.age += seconds;
    }
    if (frame.newWave && frame.roster !== "none") {
      for (const scout of this.scouts) {
        if (scout.set !== frame.roster) continue;
        context.invalidateTarget(scout.sprite);
        scout.down = false;
        scout.target = undefined;
      }
      this.aloft.set(frame.roster, {
        age: frame.waveTime,
        before: frame.lastWaveTime > frame.waveTime ? 0 : frame.lastWaveTime,
        mirrored: frame.mirrored,
        course: frame.course,
        fresh: true,
      });
    }
    for (const scout of this.scouts) {
      const flight = this.aloft.get(scout.set);
      if (flight) this.fly(scout, flight, frame, context);
      else scout.sprite.setVisible(false);
    }
    for (const [set, flight] of this.aloft) {
      flight.fresh = false;
      if (!this.scouts.some((scout) => scout.set === set && (scout.sprite.visible || flight.age < scout.entry)))
        this.aloft.delete(set);
    }
  }

  /** Where `scout` is `age` seconds after it entered, and whether it has left the screen. */
  private place(scout: Scout, age: number, flight: Aloft, context: FlightContext) {
    const { path = "cross", slot, fromRight, altitude } = scout;
    if (path === "cross" || !slot) {
      const progress = scoutProgress(age * this.speed, fromRight);
      const { x, y } = scoutPosition(progress, fromRight, flight.course, altitude);
      return {
        x: flight.mirrored ? playfieldWidth - x : x,
        y,
        scale: 1,
        heading: undefined,
        flipped: fromRight !== flight.mirrored,
        done: !scoutOnScreen(progress),
      };
    }
    const flipped = fromRight !== flight.mirrored;
    const flip = (x: number) => (flipped ? playfieldWidth - x : x);
    // A dive from station is aimed at where the fighter is as the scout leaves its place.
    if (path === "station" && scout.target === undefined && age * this.speed >= stationDiveTime(slot))
      scout.target = flip(context.ship.x);
    const flown = scoutPathPlace(path, age * this.speed, slot, scout.target);
    const heading = flown.heading === undefined ? undefined : flipped ? Math.PI - flown.heading : flown.heading;
    return { x: flip(flown.x), y: flown.y + altitude, scale: flown.scale, heading, flipped: false, done: flown.done };
  }

  private fly(scout: Scout, flight: Aloft, frame: ScoutFrame, context: FlightContext) {
    const { sprite, down, entry, leader } = scout;
    const entering = flight.fresh || !sprite.visible;
    const age = flight.age - entry;
    const flown = age >= 0 && !down ? this.place(scout, age, flight, context) : undefined;
    sprite.setVisible(flown !== undefined && !flown.done);
    if (!flown || !sprite.visible) return;
    scout.fullScale ??= sprite.scaleX;
    sprite.setFlipX(flown.flipped).setScale(scout.fullScale * flown.scale);
    if (flown.heading !== undefined || flown.flipped || (scout.path ?? "cross") === "cross")
      sprite.setRotation(flown.heading ?? 0);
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
      flight.before < entry + scoutRules.fanDelay &&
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
