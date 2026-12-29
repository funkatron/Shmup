// Drone lasers in flight: the shared volley clock, firing a volley from the wing, and each beam's
// sweep through enemies, enemy shots and valley buildings, drawn as it goes. Beam speed, length and
// damage, and the beam's geometry, are pure rules in src/drone-fire.ts.
import type Phaser from "phaser";
import { beamDelta, beamOutline, type BeamDelta } from "../beam-delta";
import { beamEnd, beamGone, beamHeading, droneRules, droneVolley, stepBeam, type DroneRules } from "../drone-fire";
import type { EnemyShot } from "../enemy-shot";
import type { FormationName } from "../formation-hud";
import { playfieldHeight } from "../resolution";
import { segmentBoxEntry } from "../rules";
import type { Obstacle, obstacleField } from "../valley";

type Image = Phaser.GameObjects.Image;
type Point = { x: number; y: number };
/** The first valley building a segment meets, as this frame's obstacle field reports it. */
export type TerrainContact = ReturnType<typeof obstacleField>["firstObstacle"];

/** A beam in flight, from the drone that fired it. */
export type DroneBeam = {
  drone: Image;
  ink: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  dx: number;
  dy: number;
  distance: number;
  /** Enemies it has already struck, each once. */
  hits: Set<Image>;
  /** Buildings it has already damaged, by entry time, each once. */
  buildings: Set<number>;
  /** Its length and width against a normal beam: smaller in Defensive. */
  scale: number;
  /** A Defensive beam: it harms only enemy fire, and stops at the first shot it meets. */
  guard: boolean;
  /** The rules it flies by, with its own length. */
  rules: DroneRules;
  /** How its glow flares from the muzzle, scaled with it. */
  flare: BeamDelta;
};

/** What the beams ask of the scene. */
export type BeamContext = {
  /** Fresh graphics for one beam. */
  addInk(): Phaser.GameObjects.Graphics;
  readonly stats: { fired: number; hits: number; beams: { fired: number; hits: number } };
  /** The volley's sound. */
  volleyCue(): void;
  damageEnemy(actor: Image, damage: number): void;
  damageBuilding(obstacle: Obstacle, damage: number, elapsed: number): void;
  /** Sparks where a beam meets a wall, `fraction` of the way from `from` to `to`. */
  terrainImpact(from: Point, to: Point, fraction: number): void;
  /** An enemy shot a Defensive beam has destroyed, before its sprite goes. */
  shotDestroyed(shot: EnemyShot): void;
  halfWidth(actor: Image): number;
  halfHeight(actor: Image): number;
  /** Whether `actor` is one a Defensive beam shoots at, as it does enemy shots: a cruise missile. */
  isHazard(actor: Image): boolean;
};

// A drone laser starts as thin as its white-hot core and flares to its full glow.
const beamLayers = [
  [12, 0x197bff, 0.18],
  [7, 0x197bff, 0.65],
  [4, 0x5bdcff, 1],
  [1.5, 0xefffff, 1],
] as const;
const muzzleWidth = 4;
const flareLength = 30;
const beamFlare = beamDelta(muzzleWidth, beamLayers[0][0], flareLength);
/** Beams reach this far past an enemy's hit box, and this far around an enemy shot in Defensive. */
const enemyReach = 2;
const shotReach = 5;

/** The index of the first enemy shot met along (`dx`, `dy`) from `from`; -1 for none. */
function firstShotMet(from: Point, dx: number, dy: number, enemyShots: readonly EnemyShot[]) {
  let struck = -1;
  let first = Infinity;
  for (const [index, { sprite }] of enemyShots.entries()) {
    const entry = segmentBoxEntry(sprite.x - from.x, sprite.y - from.y, dx, dy, shotReach, shotReach);
    if (entry === undefined || entry > first) continue;
    first = entry;
    struck = index;
  }
  return struck;
}

export class DroneBeams {
  beams: DroneBeam[] = [];
  private cooldown = 0;

  /** Forgets every beam and the volley clock, as at the start of a flight. */
  reset() {
    this.beams = [];
    this.cooldown = 0;
  }

  /** Removes every beam from the screen, then resets. */
  clear() {
    for (const beam of this.beams) beam.ink.destroy();
    this.reset();
  }

  /**
   * Runs the volley clock for one frame and fires a volley when it is due while the cannon is held,
   * or at any time in Defensive, which also fires four times as often with smaller beams. Free and
   * Defensive drones fire only at a target they have locked; the other formations fire on every volley.
   */
  volley(
    seconds: number,
    cannonHeld: boolean,
    mode: FormationName,
    drones: readonly Image[],
    locks: ReadonlyMap<Image, Image>,
    context: BeamContext,
  ) {
    const guarding = mode === "Defensive";
    const interval = guarding ? droneRules.guardVolleySeconds : droneRules.volleySeconds;
    const fire = () => {
      const auto = mode === "Free" || guarding;
      const scale = guarding ? droneRules.guardBeamScale : 1;
      let fired = 0;
      for (const drone of drones) {
        if (auto && !locks.get(drone)?.visible) continue;
        this.fire(drone, scale, guarding, context);
        fired++;
      }
      if (fired) {
        context.stats.fired += fired;
        context.stats.beams.fired += fired;
        context.volleyCue();
      }
      return fired;
    };
    // A wait left from a slower formation never holds back a faster one.
    this.cooldown = droneVolley(
      Math.min(this.cooldown, interval),
      seconds,
      cannonHeld || guarding,
      fire,
      droneRules,
      interval,
    );
  }

  private fire(drone: Image, scale: number, guard: boolean, context: BeamContext) {
    const { dx, dy } = beamHeading(drone.rotation);
    this.beams.push({
      drone,
      ink: context.addInk(),
      x: drone.x,
      y: drone.y,
      dx,
      dy,
      distance: 0,
      hits: new Set(),
      buildings: new Set(),
      scale,
      guard,
      rules: scale === 1 ? droneRules : { ...droneRules, lengthShare: droneRules.lengthShare * scale },
      flare: scale === 1 ? beamFlare : beamDelta(muzzleWidth * scale, beamLayers[0][0] * scale, flareLength * scale),
    });
  }

  /**
   * Moves every beam one frame: it damages each enemy and building once, passes through enemy fire,
   * stops at a wall, and is dropped once it is gone. A Defensive beam damages no enemy or building:
   * it is spent on the first enemy shot it meets, which it destroys (removing it from `enemyShots`).
   */
  update(
    seconds: number,
    contact: TerrainContact,
    elapsed: number,
    actors: readonly Image[],
    enemyShots: EnemyShot[],
    context: BeamContext,
  ) {
    const { stats } = context;
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const shot = this.beams[i];
      const length = playfieldHeight * shot.rules.lengthShare;
      const span = stepBeam(shot, shot.drone.active ? shot.drone : undefined, seconds, shot.rules);
      const { head, sweptTail } = span;
      const blocker = contact(sweptTail, head, 0, 0, true);
      const wall = blocker?.fraction;
      // A beam damages a building once, like an enemy, however long it plays on the wall.
      if (blocker && !shot.guard && !shot.buildings.has(blocker.obstacle.entry)) {
        shot.buildings.add(blocker.obstacle.entry);
        context.damageBuilding(blocker.obstacle, droneRules.damage, elapsed);
      }
      const end = beamEnd(span, wall);
      const dx = end.x - sweptTail.x,
        dy = end.y - sweptTail.y;
      // A Defensive beam passes over ships; of the enemies it strikes only cruise missiles.
      for (const actor of shot.guard ? actors.filter((candidate) => context.isHazard(candidate)) : actors) {
        if (!actor.visible || shot.hits.has(actor)) continue;
        if (
          segmentBoxEntry(
            actor.x - sweptTail.x,
            actor.y - sweptTail.y,
            dx,
            dy,
            context.halfWidth(actor) + enemyReach,
            context.halfHeight(actor) + enemyReach,
          ) !== undefined
        ) {
          if (shot.hits.size === 0) stats.beams.hits++;
          shot.hits.add(actor);
          context.damageEnemy(actor, droneRules.damage);
        }
      }
      // Only Defensive beams touch enemy fire (Edward, 2026-12-25).
      const struck = shot.guard ? firstShotMet(sweptTail, dx, dy, enemyShots) : -1;
      if (struck >= 0) {
        const [met] = enemyShots.splice(struck, 1);
        context.shotDestroyed(met);
        met.sprite.destroy();
        stats.beams.hits++;
        stats.hits++;
        shot.ink.destroy();
        this.beams.splice(i, 1);
        continue;
      }
      shot.ink.clear();
      if (wall !== undefined) {
        context.terrainImpact(sweptTail, head, wall);
      } else {
        const from = Math.max(0, shot.distance - length);
        for (const [width, color, alpha] of beamLayers) {
          shot.ink.fillStyle(color, alpha);
          const outline = beamOutline(shot, shot.dx, shot.dy, from, shot.distance, width * shot.scale, shot.flare);
          shot.ink.fillPoints(outline, true);
        }
      }
      if (beamGone(shot, span, wall !== undefined, shot.rules)) {
        shot.ink.destroy();
        this.beams.splice(i, 1);
      }
    }
  }
}
