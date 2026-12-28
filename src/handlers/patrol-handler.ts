import type Phaser from "phaser";
import { coreArea, type EnemyHandler, standardLockBrackets } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import { hullHit, hullScale } from "../hull-art";
import {
  newPatrolState,
  patrolCondition,
  patrolEntrySeconds,
  lightTint,
  patrolLaunch,
  patrolLight,
  patrolMuzzleShare,
  patrolRise,
  patrolRules,
  stepPatrol,
} from "../patrol-warden";
import type { Point } from "../valley";

/** Points for downing the Warden patrol. */
export const patrolKillScore = 400;
/** The patrol's drawn hull width, in playfield pixels. */
export const patrolWidth = 120;
/** How hard a Warden that is leaving pulls away up the screen, in playfield pixels a second, each second. */
const leaveAcceleration = 260;
/** The health bar above the patrol: its width, height, gap above the hull and colours. */
const healthBar = { width: 120, height: 5, gap: 7, back: 0x452b33, fill: 0xd98b73 };

/**
 * The Warden patrol: its sprite, hit points and flight state, how it flies and fires its fans, and
 * how it takes a hit: its hull cracks as it weakens.
 */
export class PatrolHandler implements EnemyHandler {
  /** Set by the scene when it creates the patrol's sprite. */
  sprite!: Phaser.GameObjects.Image;
  hp = 0;
  /** Its flight and fan clocks; fresh each time it arrives. */
  state = newPatrolState();
  /** Its size now, as a share of its full size: it grows as it climbs out of its hangar. */
  private rise = 1;
  /** Seconds since it was told to leave; undefined while it stays to fight. */
  private leavingFor?: number;
  /** The hangar doors it lifted off from; they ride the ground, so the scene moves them while it climbs. */
  private launch: Point = patrolLaunch;

  /** Starts a flight with no patrol out. */
  reset() {
    this.hp = 0;
    this.leavingFor = undefined;
  }

  /** Brings the patrol out of its hangar's doors at `launch`, at full strength, with a growl. */
  arrive(context: FlightContext, launch: Point = patrolLaunch) {
    this.hp = patrolRules.hp;
    this.state = newPatrolState();
    this.leavingFor = undefined;
    this.launch = launch;
    this.emerge();
    context.clearFlash(this.sprite);
    this.sprite.setTexture("warden").setPosition(launch.x, launch.y).setVisible(true);
    context.cue("wardenGrowl");
  }

  /** Breaks off the fight: it holds its fire and flies away up the screen. It can still be shot down on the way. */
  leave() {
    this.leavingFor ??= 0;
  }

  /** Its size and light as it climbs out of the hangar's shadow. */
  private emerge() {
    this.rise = patrolRise(this.state.age);
    this.sprite.setScale(hullScale(this.sprite.width, "warden", patrolWidth * this.rise));
    this.sprite.setTint(lightTint(patrolLight(this.state.age)));
  }

  /** Flies a patrol that is out, fires its fans and draws its health bar. `launch` is where its hangar's doors are now. */
  step(seconds: number, context: FlightContext, launch = this.launch) {
    if (!this.sprite.visible) return;
    this.launch = launch;
    const muzzleDrop = () => this.sprite.displayHeight * patrolMuzzleShare;
    const step = stepPatrol(
      this.state,
      seconds,
      patrolCondition(this.hp).health,
      context.ship,
      muzzleDrop(),
      patrolRules,
      launch,
    );
    this.emerge();
    if (this.leavingFor !== undefined) this.leavingFor += seconds;
    const climbed = (leaveAcceleration * (this.leavingFor ?? 0) ** 2) / 2;
    this.sprite.setPosition(step.x, step.y - climbed);
    if (this.sprite.y + this.sprite.displayHeight / 2 < 0 && climbed > 0) {
      this.sprite.setVisible(false);
      context.invalidateTarget(this.sprite);
      return;
    }
    if (step.fan && this.leavingFor === undefined) {
      const y = this.sprite.y + muzzleDrop();
      context.playIncoming();
      for (const a of step.fan)
        context.enemyShot(this.sprite.x, y, patrolRules.shotSpeed * Math.cos(a), patrolRules.shotSpeed * Math.sin(a));
    }
    const { height, gap, back, fill } = healthBar;
    // The bar comes up with the light, so it does not float over a hull still in shadow.
    const shown = patrolLight(this.state.age);
    const width = healthBar.width * this.rise;
    const x = this.sprite.x - width / 2,
      y = this.sprite.y - this.sprite.displayHeight / 2 - gap;
    context.stageInk.fillStyle(back, shown);
    context.stageInk.fillRect(x, y, width, height);
    context.stageInk.fillStyle(fill, shown);
    context.stageInk.fillRect(x, y, width * patrolCondition(this.hp).health, height);
  }

  hitArea() {
    return hullHit("warden", patrolWidth * this.rise);
  }

  /** Its core, once it has climbed out of its hangar. */
  contactArea() {
    return this.state.age < patrolEntrySeconds ? undefined : coreArea(this.hitArea());
  }

  /** Brackets the whole hull's width, wider than its hit area. */
  lockBrackets(actor: Phaser.GameObjects.Image) {
    return { ...standardLockBrackets(this.hitArea(), actor), halfWidth: (patrolWidth * this.rise) / 2 };
  }

  owns(actor: Phaser.GameObjects.Image) {
    return actor === this.sprite;
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    if (!this.owns(actor)) return;
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp > 0) {
      context.flashHull(actor, patrolCondition(this.hp).cracked ? "warden-cracked" : "warden");
      return;
    }
    context.countWarden();
    context.addScore(patrolKillScore);
    actor.setVisible(false);
    context.invalidateTarget(actor);
    context.explode(actor.x, actor.y, "raider", "patrol");
  }
}
