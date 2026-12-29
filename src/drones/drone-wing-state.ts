// The drone wing as it flies: the drones and their health, the reserves banked behind them, which
// target each drone has locked, and the fighter's recent path that Trailing follows. Where each
// formation puts a drone and how it steers there are pure rules in src/drone-wing.ts.
import type Phaser from "phaser";
import { droneRules } from "../drone-fire";
import { droneSlot, droneTouches, ramDrone, steerDrone } from "../drone-wing";
import type { FormationName } from "../formation-hud";

type Image = Phaser.GameObjects.Image;
type Point = { x: number; y: number };

/** A drone: its sprite, its hit points, and the enemy hulls it is touching now. */
/** `hitFlash` is the seconds a drone that was just hit stays white. */
export type DroneSprite = Image & { hp: number; contacts: Set<Image>; hitFlash: number };

/** What the wing asks of the scene. */
export type DroneContext = {
  readonly ship: Point;
  /** A new drone sprite at `x`, `y`. */
  spawnDrone(x: number, y: number): Image;
  burst(x: number, y: number): void;
  /** Plays the lock cue, once per flight. */
  signalLock(): void;
  halfWidth(actor: Image): number;
  /** Enemies the drones guard against as they do enemy shots: cruise missiles in flight. */
  hazards(): readonly Image[];
  /** Whether `actor` is on the ground, where a drone flies over it. */
  isGround(actor: Image): boolean;
  /** A drone has flown into `actor`, or `actor` into it. */
  struck(actor: Image): void;
};

const droneHp = 3;
/** Tints by hit points left: a drone survives two hits. */
const damagedTint: Record<number, number> = { 2: 0xffccaa, 1: 0xff8877 };
/** A hit drone is filled white for a moment, so the hit shows in any formation (Edward, 2026-12-24). */
const hitFlash = { seconds: 0.1, color: 0xffffff };
/** Drones launch this far above the fighter's centre. */
const launchAbove = 12;
/** The fighter's path is sampled this often, in seconds, and this many samples are kept. */
const historySeconds = 0.04;
const historyLength = 64;
/** Free and Defensive drones look for a new target this often, in seconds. */
const scanSeconds = 0.25;
/** The Roll orbit's angular speed, in radians per second. */
const orbitSpeed = 2.25;

const inPlayfield = (a: Image) => a.visible && a.x >= 0 && a.x <= 360 && a.y >= 0 && a.y <= 480;
const within = (a: Point, b: Point, radius: number) => Math.hypot(a.x - b.x, a.y - b.y) <= radius;

export class DroneWing {
  drones: DroneSprite[] = [];
  /** Drones waiting to launch when one is destroyed. */
  reserves = 0;
  /** Each drone's locked target: an enemy, or in Defensive an enemy shot. */
  readonly locks = new Map<Image, Image>();
  /** In Defensive, the drones ramming a shot this frame, and the shot each is ramming. */
  readonly rams = new Map<Image, Image>();
  private orbit = 0;
  private history: Point[] = [];
  private historyTime = 0;
  private scanTime = 0;

  reset() {
    this.drones = [];
    this.locks.clear();
    this.rams.clear();
    this.reserves = 0;
    this.orbit = 0;
    this.restartHistory();
    this.scanTime = 0;
  }

  /** Forgets the path flown so far, so Trailing follows only what comes next. */
  restartHistory() {
    this.history = [];
    this.historyTime = 0;
  }

  /** Launches one drone just above the fighter. */
  deploy(context: DroneContext) {
    const sprite = context.spawnDrone(context.ship.x, context.ship.y - launchAbove);
    this.drones.push(Object.assign(sprite, { hp: droneHp, contacts: new Set<Image>(), hitFlash: 0 }));
  }

  /** Launches or removes drones until `count` fly. */
  setCount(count: number, context: DroneContext) {
    while (this.drones.length < count) this.deploy(context);
    while (this.drones.length > count) {
      const drone = this.drones.pop()!;
      this.locks.delete(drone);
      drone.destroy();
    }
  }

  /** One hit on drone `index`: it dims, and on its last hit point it is lost and a reserve launches. */
  damage(index: number, context: DroneContext) {
    const drone = this.drones[index];
    context.burst(drone.x, drone.y);
    if (--drone.hp > 0) {
      drone.setTintFill(hitFlash.color);
      drone.hitFlash = hitFlash.seconds;
      return;
    }
    this.drones.splice(index, 1);
    this.locks.delete(drone);
    this.rams.delete(drone);
    drone.destroy();
    if (this.reserves > 0) {
      this.reserves--;
      this.deploy(context);
    }
  }

  /** Drops every lock on `target`. */
  forget(target: Image) {
    for (const [drone, locked] of this.locks) if (locked === target) this.locks.delete(drone);
  }

  /**
   * One frame: records the fighter's path, picks targets in Free and Defensive, flies each drone to
   * its place in `mode`, and damages a drone each time it first touches an enemy hull. In Defensive
   * the targets are enemy shots inside the guard circle, picked every frame, and a shot that gets
   * within the ram radius sends the nearest free drone dashing into it.
   */
  step(
    seconds: number,
    mode: FormationName,
    actors: readonly Image[],
    enemyShots: readonly { sprite: Image }[],
    context: DroneContext,
  ) {
    const { ship } = context;
    this.historyTime += seconds;
    while (this.historyTime >= historySeconds) {
      this.historyTime -= historySeconds;
      this.history.unshift({ x: ship.x, y: ship.y });
      if (this.history.length > historyLength) this.history.pop();
    }
    if (!this.drones.length) return;
    for (const drone of this.drones) {
      if (drone.hitFlash <= 0) continue;
      drone.hitFlash -= seconds;
      // Back to the tint that shows its health.
      if (drone.hitFlash <= 0) drone.setTint(damagedTint[drone.hp]);
    }
    this.orbit += seconds * orbitSpeed;
    const enemies = actors.filter(inPlayfield);
    const count = this.drones.length;
    const guarding = mode === "Defensive";
    const shots = guarding ? [...enemyShots.map((shot) => shot.sprite), ...context.hazards()].filter(inPlayfield) : [];
    const available = new Set(guarding ? shots.filter((shot) => within(shot, ship, droneRules.guardRadius)) : enemies);
    const shared = mode !== "Defensive" && enemies.length === 1;
    const auto = mode === "Free" || mode === "Defensive";
    if (!auto) {
      this.locks.clear();
      available.clear();
    }
    this.scanTime += seconds;
    const scanDue = this.scanTime >= scanSeconds;
    if (scanDue) this.scanTime %= scanSeconds;
    const scanning = scanDue || guarding;
    for (const [drone, target] of this.locks) {
      if (!(shared ? available.has(target) : available.delete(target))) this.locks.delete(drone);
    }
    for (const drone of this.drones) {
      if (!scanning || this.locks.has(drone)) continue;
      let best: Image | undefined;
      let range = Infinity;
      for (const target of available) {
        const from = mode === "Defensive" ? ship : drone;
        const distance = Math.hypot(target.x - from.x, target.y - from.y);
        if (distance < range) {
          best = target;
          range = distance;
        }
      }
      if (best) {
        this.locks.set(drone, best);
        context.signalLock();
        if (!shared) available.delete(best);
      }
    }
    this.assignRams(guarding ? shots : [], ship);
    for (let i = count - 1; i >= 0; i--) {
      const drone = this.drones[i];
      const target = this.locks.get(drone);
      const rammed = this.rams.get(drone);
      const slot = droneSlot(mode, i, count, ship, this.history, this.orbit, target);
      const pose = rammed ? ramDrone(drone, rammed, seconds) : steerDrone(drone, slot, target, mode, seconds);
      drone.setPosition(pose.x, pose.y);
      drone.setRotation(pose.rotation);
      for (const actor of drone.contacts) {
        if (!enemies.includes(actor) || !droneTouches(drone, actor, context.halfWidth(actor)))
          drone.contacts.delete(actor);
      }
      for (const actor of enemies) {
        if (context.isGround(actor)) continue;
        if (drone.contacts.has(actor) || !droneTouches(drone, actor, context.halfWidth(actor))) continue;
        drone.contacts.add(actor);
        context.struck(actor);
        this.damage(i, context);
        if (drone.hp === 0) break;
      }
    }
  }

  /** Sends the nearest free drone at each shot inside the ram radius, nearest the fighter first. */
  private assignRams(shots: readonly Image[], ship: Point) {
    this.rams.clear();
    const threats = shots
      .filter((shot) => within(shot, ship, droneRules.ramRadius))
      .sort((a, b) => Math.hypot(a.x - ship.x, a.y - ship.y) - Math.hypot(b.x - ship.x, b.y - ship.y));
    for (const shot of threats) {
      let nearest: Image | undefined;
      let range = Infinity;
      for (const drone of this.drones) {
        if (this.rams.has(drone)) continue;
        const distance = Math.hypot(shot.x - drone.x, shot.y - drone.y);
        if (distance < range) {
          nearest = drone;
          range = distance;
        }
      }
      if (!nearest) return;
      this.rams.set(nearest, shot);
    }
  }
}
