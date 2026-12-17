import type Phaser from "phaser";
import { type EnemyHandler, standardLockBrackets } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import { hullHit } from "../hull-art";
import { newPatrolState, patrolCondition, patrolMuzzleShare, patrolRules, stepPatrol } from "../patrol-warden";

/** Points for downing the Warden patrol. */
export const patrolKillScore = 400;
/** The patrol's drawn hull width, in playfield pixels. */
export const patrolWidth = 120;
/** Where the patrol enters from. */
const entry = { x: 180, y: -40 };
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

  /** Starts a flight with no patrol out. */
  reset() {
    this.hp = 0;
  }

  /** Brings the patrol in at full strength, with a growl. */
  arrive(context: FlightContext) {
    this.hp = patrolRules.hp;
    this.state = newPatrolState();
    context.clearFlash(this.sprite);
    this.sprite.setTexture("warden").setPosition(entry.x, entry.y).setVisible(true);
    context.cue("wardenGrowl");
  }

  /** Flies a patrol that is out, fires its fans and draws its health bar. */
  step(seconds: number, context: FlightContext) {
    if (!this.sprite.visible) return;
    const muzzleDrop = () => this.sprite.displayHeight * patrolMuzzleShare;
    const step = stepPatrol(this.state, seconds, patrolCondition(this.hp).health, context.ship, muzzleDrop());
    this.sprite.setPosition(step.x, step.y);
    if (step.fan) {
      const y = this.sprite.y + muzzleDrop();
      context.playIncoming();
      for (const a of step.fan)
        context.enemyShot(this.sprite.x, y, patrolRules.shotSpeed * Math.cos(a), patrolRules.shotSpeed * Math.sin(a));
    }
    const { width, height, gap, back, fill } = healthBar;
    const x = this.sprite.x - width / 2,
      y = this.sprite.y - this.sprite.displayHeight / 2 - gap;
    context.stageInk.fillStyle(back, 1);
    context.stageInk.fillRect(x, y, width, height);
    context.stageInk.fillStyle(fill, 1);
    context.stageInk.fillRect(x, y, width * patrolCondition(this.hp).health, height);
  }

  hitArea() {
    return hullHit("warden", patrolWidth);
  }

  /** Brackets the whole hull's width, wider than its hit area. */
  lockBrackets(actor: Phaser.GameObjects.Image) {
    return { ...standardLockBrackets(this.hitArea(), actor), halfWidth: patrolWidth / 2 };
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
