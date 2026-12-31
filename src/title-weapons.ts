// The title's fighter in action: the flight's own cannon, missiles and drones at full weapon levels, one after
// another as their callouts take their turns (Edward, 2026-12-31: "use the real game cannons and missiles and
// drone activity"). Rates, speeds, headings, formations and colours all come from the modules the flight uses.
// Positions here are the flight's own playfield pixels; src/title-scene.ts shows them at twice their size, as
// it does the fighter.
import type Phaser from "phaser";
import { cannonPods, cannonRules, cannonTrigger, cannonVolley, restedCannon, type CannonTrigger } from "./cannon-fire";
import { steerDrone } from "./drone-wing";
import { DroneBeams, type BeamContext } from "./drones/drone-beams";
import { DroneWing, type DroneContext } from "./drones/drone-wing-state";
import {
  drawBolt,
  drawMissileTrail,
  drawMuzzleFlash,
  extendMissileTrail,
  muzzleFlashMs,
  type FlashInk,
  type TrailPoint,
} from "./fighter-fire-art";
import type { FormationName } from "./formation-hud";
import { flyMissile, missileExhaustPower, missileRules, missileVolley, type MissileLaunch } from "./missile-flight";
import { drawFighterPlume, type PlumeInk } from "./missile-plume";
import { playfieldHeight, playfieldWidth } from "./resolution";
import { maxWeaponLevel } from "./rules";
import { titleShip, turnSeconds, type TitleTurn } from "./title-art";

type Image = Phaser.GameObjects.Image;
type Point = { x: number; y: number };

/** Where each drone waits beside the fighter when its turn is not on: the places on the approved drawing. */
const droneRest: readonly Point[] = [
  { x: -39, y: 8 },
  { x: 39, y: 8 },
  { x: -29, y: 31 },
  { x: 29, y: 31 },
];
/** The formations the drones fly during their turn, for an equal time each. */
const shownFormations: readonly FormationName[] = ["Ahead", "Roll", "Spread"];
/** Fire is dropped once it is this far outside the playfield, where nothing of it shows. */
const outside = 24;

type Bolt = Point & { rotation: number };
type Missile = MissileLaunch & { sprite: Image; points: TrailPoint[] };
type Flash = Point & { ageMs: number };

/** What the weapons ask of the scene that shows them. */
export type TitleWeaponsContext = {
  /** Fresh graphics for one drone beam. */
  addInk(): Phaser.GameObjects.Graphics;
  addMissile(x: number, y: number): Image;
  addDrone(x: number, y: number): Image;
};

export class TitleWeapons {
  bolts: Bolt[] = [];
  missiles: Missile[] = [];
  readonly wing = new DroneWing();
  readonly beams = new DroneBeams();
  /** The wing pods a fighter with a full cannon carries. */
  readonly pods = cannonPods(maxWeaponLevel, titleShip);
  private flashes: Flash[] = [];
  private trigger: CannonTrigger = restedCannon;
  private missileWait = 0;
  private readonly beamContext: BeamContext;
  private readonly droneContext: DroneContext;

  constructor(private readonly context: TitleWeaponsContext) {
    // Nothing on the title can be hit, so the calls about hits do nothing.
    const nothing = () => {};
    this.beamContext = {
      addInk: () => context.addInk(),
      stats: { fired: 0, hits: 0, beams: { fired: 0, hits: 0 } },
      volleyCue: nothing,
      damageEnemy: nothing,
      damageBuilding: nothing,
      terrainImpact: nothing,
      shotDestroyed: nothing,
      halfWidth: () => 0,
      halfHeight: () => 0,
      isHazard: () => false,
    };
    this.droneContext = {
      ship: titleShip,
      spawnDrone: (x, y) => context.addDrone(x, y),
      burst: nothing,
      signalLock: nothing,
      halfWidth: () => 0,
      hazards: () => [],
      isGround: () => false,
      struck: nothing,
    };
    this.wing.setCount(droneRest.length, this.droneContext);
    this.wing.drones.forEach((drone, i) =>
      drone.setPosition(titleShip.x + droneRest[i].x, titleShip.y + droneRest[i].y),
    );
  }

  /** One step of the flight's length: whoever has the turn fires, and what is already in the air flies on. */
  step(seconds: number, turn: TitleTurn) {
    this.stepCannon(seconds, turn.feature === "cannon");
    this.stepMissiles(seconds, turn.feature === "missiles");
    this.stepDrones(seconds, turn);
  }

  private stepCannon(seconds: number, held: boolean) {
    for (const flash of this.flashes) flash.ageMs += seconds * 1000;
    this.flashes = this.flashes.filter((flash) => flash.ageMs < muzzleFlashMs);
    for (const bolt of this.bolts) {
      bolt.x += Math.sin(bolt.rotation) * cannonRules.speed * seconds;
      bolt.y -= Math.cos(bolt.rotation) * cannonRules.speed * seconds;
    }
    this.bolts = this.bolts.filter((bolt) => !isOutside(bolt));
    // A flight remembers a press and fires once more; here that volley would land in the missiles' turn.
    const { fires, ...trigger } = cannonTrigger({ ...this.trigger, queued: false }, held, seconds);
    this.trigger = trigger;
    if (!fires) return;
    for (const { x, y, angle } of cannonVolley(maxWeaponLevel, titleShip, this.pods)) {
      this.bolts.push({ x, y, rotation: angle });
      this.flashes.push({ x, y, ageMs: 0 });
    }
  }

  private stepMissiles(seconds: number, held: boolean) {
    this.missiles = this.missiles.filter((missile) => {
      if (flyMissile(missile.sprite, missile, titleShip, seconds))
        extendMissileTrail(missile.points, missile.sprite, missile.age);
      if (!isOutside(missile.sprite)) return true;
      missile.sprite.destroy();
      return false;
    });
    this.missileWait = Math.max(0, this.missileWait - seconds);
    if (!held || this.missileWait > 0) return;
    this.missileWait = missileRules.cooldownSeconds;
    for (const { rail, heading } of missileVolley(maxWeaponLevel)) {
      const sprite = this.context.addMissile(titleShip.x + rail.x, titleShip.y + rail.y);
      this.missiles.push({ age: 0, rail, heading, sprite, points: [] });
    }
  }

  private stepDrones(seconds: number, { feature, into }: TitleTurn) {
    const active = feature === "drones";
    const share = Math.floor((into / turnSeconds) * shownFormations.length);
    const formation = shownFormations[Math.min(shownFormations.length - 1, share)];
    this.beams.update(seconds, () => undefined, 0, [], [], this.beamContext);
    this.beams.volley(seconds, active, formation, this.wing.drones, this.wing.locks, this.beamContext);
    if (active) {
      this.wing.step(seconds, formation, [], [], this.droneContext);
      return;
    }
    this.wing.drones.forEach((drone, i) => {
      const slot = { x: titleShip.x + droneRest[i].x, y: titleShip.y + droneRest[i].y, angle: 0 };
      const pose = steerDrone(drone, slot, undefined, "Ahead", seconds);
      drone.setPosition(pose.x, pose.y).setRotation(pose.rotation);
    });
  }

  /** Draws the bolts, and the missiles' smoke and flames, on `under`, and the muzzle flashes on `over`. */
  draw(under: PlumeInk, over: FlashInk, nowMs: number) {
    for (const { points, age } of this.missiles) drawMissileTrail(under, points, age);
    for (const { sprite, age } of this.missiles)
      drawFighterPlume(under, sprite, missileExhaustPower(age), missileRules.plumeLength, nowMs);
    for (const bolt of this.bolts) drawBolt(under, bolt);
    for (const { x, y, ageMs } of this.flashes) drawMuzzleFlash(over, x, y, 1 - ageMs / muzzleFlashMs);
  }
}

const isOutside = ({ x, y }: Point) =>
  x < -outside || x > playfieldWidth + outside || y < -outside || y > playfieldHeight + outside;
