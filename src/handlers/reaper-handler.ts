import type Phaser from "phaser";
import { beamDelta, beamOutline, beamWidthAt, reaperCoreShare } from "../beam-delta";
import { coreArea, type EnemyHandler } from "../enemy-handler";
import type { ReaperArrival, ReaperLane } from "../encounters";
import type { FlightContext } from "../flight-context";
import {
  reaperBladeCone,
  reaperCrackedShare,
  reaperDrift,
  reaperFirstCooldown,
  reaperMuzzleDrop,
  reaperRules,
  reaperShown,
  reaperStriking,
  stepReaper,
  type ReaperState,
} from "../reaper";

/** One Reaper of the route: the valley's opener or one of the twins. */
export type Reaper = ReaperState & {
  sprite: Phaser.GameObjects.Image;
  arrives: number;
  lane: ReaperLane;
  firstCooldown: number;
  spawned: boolean;
  hp: number;
  bladeHit: boolean;
};

/** Points for downing one Reaper. */
export const reaperKillScore = 750;
/** A Reaper's hit area. */
export const reaperHit = { halfWidth: 40, halfHeight: (40 * 58) / 104 };
/** Seconds before the Super Warden after which no Reaper arrives. */
const lastArrivalSeconds = 3;
/** A Reaper's displayed width. */
const reaperWidth = 80;
/** The blade's glow layers, outermost first: width, colour and opacity. */
const reaperBladeLayers = [
  [19, 0xff481a, 0.35],
  [10, 0xff8548, 1],
  [3, 0xfff7db, 1],
] as const;
const reaperBladeWidth = reaperBladeLayers[0][0];
// How far outside the blade's drawn edge the Reaper's sweep still catches the ship.
const reaperBladeReach = 5.5;
// How far past the blade's drawn length its tip still catches the ship.
const reaperBladeTipReach = 8;
// The blade starts under the hull, so its flare runs past the nose (34 pixels out) to show.
const reaperBladeDelta = beamDelta(reaperHit.halfWidth * 2 * reaperCoreShare, reaperBladeWidth, 70);
/** The warning cone drawn while a Reaper aims its blade: segments along its arc, fill and outline. */
const coneSegments = 16;
const coneFill = [0xff7437, 0.15] as const;
const coneLine = [1, 0xffa36c, 0.8] as const;
/** The health bar above a Reaper: offset from its centre, size and colours. */
const healthBar = { left: -40, top: -48, width: 80, height: 4, back: 0x452e34, fill: 0xdba17b };

/** The route's Reapers, and how a Reaper takes a hit: its hull cracks below a share of its hit points. */
export class ReaperHandler implements EnemyHandler {
  reapers: Reaper[] = [];

  /** Starts a flight with one hidden Reaper per arrival, each sprite made by `makeSprite`. */
  reset(arrivals: readonly ReaperArrival[], makeSprite: () => Phaser.GameObjects.Image) {
    this.reapers = arrivals.map(({ time, lane }) => ({
      sprite: makeSprite(),
      arrives: time,
      lane,
      // The second twin opens half a cycle after the first, so they take turns.
      firstCooldown: reaperFirstCooldown(lane),
      spawned: false,
      hp: reaperRules.hp,
      age: 0,
      phase: 0,
      cooldown: 0,
      attack: 0,
      attackAge: 0,
      volley: 0,
      aim: 0,
      bladeHit: false,
    }));
  }

  /** Brings in each Reaper when its time comes, then flies it, fires its fans and swings its blade. */
  step(seconds: number, frame: { elapsed: number; untilBoss: number }, context: FlightContext) {
    for (const reaper of this.reapers) this.stepOne(reaper, seconds, frame, context);
  }

  private stepOne(
    reaper: Reaper,
    seconds: number,
    frame: { elapsed: number; untilBoss: number },
    context: FlightContext,
  ) {
    const r = reaper.sprite;
    if (!reaper.spawned && frame.elapsed >= reaper.arrives && frame.untilBoss > lastArrivalSeconds) {
      reaper.spawned = true;
      reaper.hp = reaperRules.hp;
      reaper.age = reaper.phase = reaper.attack = reaper.attackAge = reaper.volley = 0;
      reaper.unveiled = undefined;
      reaper.cooldown = reaper.firstCooldown;
      const { x } = reaperDrift(reaper.lane, 0);
      r.setTexture("warden")
        .setScale(reaperWidth / r.width)
        .setPosition(x, -100)
        .setVisible(true);
      // Twins that drop in in full view come together; one growl announces both.
      if (reaperRules.cloak <= 0 && reaper.lane !== 1) context.cue("wardenGrowl");
    }
    if (!r.visible) return;
    // One Reaper strikes at a time (Edward, 2026-12-28); a downed one holds nobody back.
    const waits = this.reapers.some((other) => other !== reaper && other.sprite.visible && reaperStriking(other));
    const hpShare = reaper.hp / reaperRules.hp;
    const step = stepReaper(reaper, r, seconds, reaper.lane, hpShare, context.ship, reaperRules, waits);
    // Nothing announces a cloaked Reaper; the growl comes as its cloak falls.
    if (step.unveils) context.cue("wardenGrowl");
    // It closes on its target from where it was drawn, so a pushed Reaper eases back once clear.
    const kept = context.fearPush(r);
    r.setPosition(kept.x, kept.y);
    if (step.fan && !context.holdsFire(r)) {
      for (const a of step.fan) {
        context.enemyShot(
          r.x,
          r.y + reaperMuzzleDrop,
          reaperRules.shotSpeed * Math.cos(a),
          reaperRules.shotSpeed * Math.sin(a),
        );
      }
      context.playIncoming();
    }
    if (step.bladeStarted) reaper.bladeHit = false;
    const ink = context.stageInk;
    if (step.aiming !== undefined) {
      const [a, b] = reaperBladeCone(step.aiming);
      const points = [
        { x: r.x, y: r.y },
        ...Array.from({ length: coneSegments + 1 }, (_, i) => ({
          x: r.x + reaperRules.bladeLength * Math.cos(a + ((b - a) * i) / coneSegments),
          y: r.y + reaperRules.bladeLength * Math.sin(a + ((b - a) * i) / coneSegments),
        })),
      ];
      ink.fillStyle(...coneFill).fillPoints(points, true);
      ink.lineStyle(...coneLine).strokePoints(points, true);
    }
    if (step.sweeping !== undefined) {
      const a = step.sweeping;
      for (const [width, color, alpha] of reaperBladeLayers) {
        const blade = beamOutline(r, Math.cos(a), Math.sin(a), 0, reaperRules.bladeLength, width, reaperBladeDelta);
        ink.fillStyle(color, alpha).fillPoints(blade, true);
      }
      const dx = context.ship.x - r.x,
        dy = context.ship.y - r.y;
      const along = dx * Math.cos(a) + dy * Math.sin(a),
        perp = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
      if (
        !reaper.bladeHit &&
        along >= 0 &&
        along <= reaperRules.bladeLength + reaperBladeTipReach &&
        perp < beamWidthAt(along, reaperBladeWidth, reaperBladeDelta) / 2 + reaperBladeReach
      ) {
        reaper.bladeHit = true;
        context.fighterStruck("blade");
      }
    }
    // The bar would give a cloaked Reaper away, so it comes with the hull.
    const shown = reaperShown(reaper);
    if (shown <= 0) return;
    const { left, top, width, height, back, fill } = healthBar;
    ink.fillStyle(back, shown).fillRect(r.x + left, r.y + top, width, height);
    ink.fillStyle(fill, shown).fillRect(r.x + left, r.y + top, (width * reaper.hp) / reaperRules.hp, height);
  }

  hitArea() {
    return reaperHit;
  }

  /** A cloaked Reaper passes over the fighter: nobody should lose a ship to a hull they could not see. */
  contactArea(actor: Phaser.GameObjects.Image) {
    return this.hidden(actor) ? undefined : coreArea(this.hitArea());
  }

  /** Hidden until its cloak has quite fallen. Shots still strike it, for a pilot who spots the shimmer. */
  hidden(actor: Phaser.GameObjects.Image) {
    const reaper = this.reapers.find((r) => r.sprite === actor);
    return reaper !== undefined && reaperShown(reaper) < 1;
  }

  owns(actor: Phaser.GameObjects.Image) {
    return this.reapers.some((r) => r.sprite === actor);
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext) {
    const reaper = this.reapers.find((r) => r.sprite === actor);
    if (!reaper) return;
    reaper.hp = Math.max(0, reaper.hp - damage);
    if (reaper.hp > 0) {
      context.flashHull(actor, reaper.hp / reaperRules.hp <= reaperCrackedShare ? "warden-cracked" : "warden");
      return;
    }
    actor.setVisible(false);
    context.addScore(reaperKillScore);
    context.invalidateTarget(actor);
    context.explode(actor.x, actor.y, "carrier", "reaper");
  }
}
