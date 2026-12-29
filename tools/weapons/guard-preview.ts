// The Defensive preview on the weapons tool's drone page: the game's own drone wing and beams
// (src/drones) guarding the fighter against aimed enemy shots and missiles, with the game's own
// catch and hit rules (src/enemy-shot.ts). The incoming fire is the tool's: one round at a time from
// around the top of the screen, aimed at the fighter, at the raider's shot speed or the frigate's
// missile speed.
import type Phaser from "phaser";
import { DroneBeams, type BeamContext, type TerrainContact } from "../../src/drones/drone-beams";
import { DroneWing, type DroneContext } from "../../src/drones/drone-wing-state";
import { catchingDrone, droneCatchRadius, flyShot, shotHitsFighter, shotOffscreen } from "../../src/enemy-shot";
import { fighterShotRadius } from "../../src/fighter-shape";
import type { FormationName } from "../../src/formation-hud";
import { frigateRules } from "../../src/frigate";
import { raiderRules } from "../../src/raider";

type Image = Phaser.GameObjects.Image;
type Point = { x: number; y: number };

/** What fires at the fighter. */
export type Incoming = "none" | "shots" | "missiles" | "both";
export const incomingIds: readonly Incoming[] = ["none", "shots", "missiles", "both"];

/** Where incoming rounds start, in turn, and how often one is fired. */
export const incomingRules = {
  intervalSeconds: 0.45,
  /** Seconds before the first round, so the drones can launch and take their places. */
  firstSeconds: 0.8,
  sources: [
    { x: 60, y: -6 },
    { x: 300, y: -6 },
    { x: -6, y: 90 },
    { x: 366, y: 90 },
    { x: 180, y: -6 },
    { x: 120, y: -6 },
    { x: 366, y: 30 },
    { x: 240, y: -6 },
    { x: -6, y: 30 },
  ],
};
/** Lost drones are replaced from this many reserves, so the preview keeps guarding until Restart. */
const spareDrones = 1000;

/** A stand-in for a Phaser image: only what the wing and beams read and call. */
export class Stand {
  rotation = 0;
  visible = true;
  active = true;
  tint = 0xffffff;
  constructor(
    public x: number,
    public y: number,
  ) {}
  setPosition(x: number, y: number) {
    this.x = x;
    this.y = y;
    return this;
  }
  setRotation(rotation: number) {
    this.rotation = rotation;
    return this;
  }
  setTintFill(tint: number) {
    return this.setTint(tint);
  }

  setTint(tint: number) {
    this.tint = tint;
    return this;
  }
  destroy() {
    this.active = false;
    this.visible = false;
  }
}
const asImage = (stand: Stand) => stand as unknown as Image;

/** One filled layer of a beam, as the game draws it. */
export type InkFill = { color: number; alpha: number; points: Point[] };
/** Keeps the layers a beam draws each frame, for the canvas to paint. */
export class BeamInk {
  fills: InkFill[] = [];
  private color = 0;
  private alpha = 1;
  clear() {
    this.fills = [];
    return this;
  }
  fillStyle(color: number, alpha = 1) {
    this.color = color;
    this.alpha = alpha;
    return this;
  }
  fillPoints(points: readonly Point[]) {
    this.fills.push({ color: this.color, alpha: this.alpha, points: points.map(({ x, y }) => ({ x, y })) });
    return this;
  }
  destroy() {
    this.fills = [];
  }
}

/** An enemy round in flight, shaped as the game keeps them; a missile has an age. */
export type Round = { sprite: Image; vx: number; vy: number; missileAge?: number };
/** The preview's target, which the beams can also strike. */
export type Hull = { sprite: Stand; halfWidth: number; halfHeight: number; strike(damage: number): void };

/** The velocity of a round from `from` aimed at `at`, at `speed` pixels per second. */
export function aimedVelocity(from: Point, at: Point, speed: number) {
  const dx = at.x - from.x,
    dy = at.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  return { vx: (dx / length) * speed, vy: (dy / length) * speed };
}

/** Whether round number `count` is a missile, for what is firing. */
export const firesMissile = (incoming: Incoming, count: number) =>
  incoming === "missiles" || (incoming === "both" && count % 2 === 1);

const noTerrain = (() => undefined) as unknown as TerrainContact;

export class GuardPreview {
  readonly wing = new DroneWing();
  readonly beams = new DroneBeams();
  rounds: Round[] = [];
  /** Rounds stopped by beams, taken by drones, and that reached the fighter; drones lost. */
  readonly tally = { stopped: 0, caught: 0, hits: 0, lost: 0 };
  private wait = incomingRules.firstSeconds;
  private fired = 0;
  private elapsed = 0;
  private hull: Hull | undefined;
  private readonly stats = { fired: 0, hits: 0, beams: { fired: 0, hits: 0 } };
  private readonly droneContext: DroneContext;
  private readonly beamContext: BeamContext;

  constructor(readonly ship: Point) {
    const halfWidth = (actor: Image) => (this.hull && actor === asImage(this.hull.sprite) ? this.hull.halfWidth : 0);
    this.droneContext = {
      ship,
      spawnDrone: (x, y) => asImage(new Stand(x, y)),
      burst: () => {},
      signalLock: () => {},
      halfWidth,
      // Nor anything on the ground.
      isGround: () => false,
      // The preview has no cruise missiles.
      hazards: () => [],
      struck: () => {},
    };
    this.beamContext = {
      addInk: () => new BeamInk() as unknown as Phaser.GameObjects.Graphics,
      stats: this.stats,
      volleyCue: () => {},
      damageEnemy: (_actor, damage) => this.hull?.strike(damage),
      damageBuilding: () => {},
      terrainImpact: () => {},
      shotDestroyed: () => {},
      halfWidth,
      halfHeight: (actor) => (this.hull && actor === asImage(this.hull.sprite) ? this.hull.halfHeight : 0),
      isHazard: () => false,
    };
    this.reset();
  }

  /** Starts again: no drones, rounds or beams, and every count at zero. */
  reset() {
    this.wing.reset();
    this.wing.reserves = spareDrones;
    this.beams.reset();
    this.rounds = [];
    Object.assign(this.tally, { stopped: 0, caught: 0, hits: 0, lost: 0 });
    this.stats.hits = 0;
    this.wait = incomingRules.firstSeconds;
    this.fired = 0;
    this.elapsed = 0;
  }

  /**
   * One frame, in the game's order: the wing flies and locks, rounds move and are caught or hit the
   * fighter, then beams sweep and the next volley fires. `count` drones fly in `mode`.
   */
  step(seconds: number, mode: FormationName, count: number, incoming: Incoming, hull?: Hull) {
    this.elapsed += seconds;
    this.hull = hull;
    this.wing.setCount(count, this.droneContext);
    this.fire(seconds, incoming);
    const actors = hull?.sprite.visible ? [asImage(hull.sprite)] : [];
    this.wing.step(seconds, mode, actors, this.rounds, this.droneContext);
    this.moveRounds(seconds, mode);
    this.beams.update(seconds, noTerrain, this.elapsed, actors, this.rounds, this.beamContext);
    this.beams.volley(seconds, false, mode, this.wing.drones, this.wing.locks, this.beamContext);
    this.tally.stopped = this.stats.hits;
    this.tally.lost = spareDrones - this.wing.reserves;
  }

  private fire(seconds: number, incoming: Incoming) {
    if (incoming === "none") return;
    this.wait -= seconds;
    if (this.wait > 0) return;
    this.wait += incomingRules.intervalSeconds;
    const { sources } = incomingRules;
    const from = sources[this.fired % sources.length];
    const missile = firesMissile(incoming, this.fired);
    this.fired++;
    const { vx, vy } = aimedVelocity(from, this.ship, missile ? frigateRules.missileSpeed : raiderRules.shotSpeed);
    const sprite = asImage(new Stand(from.x, from.y).setRotation(Math.atan2(vx, -vy)));
    this.rounds.push(missile ? { sprite, vx, vy, missileAge: 0 } : { sprite, vx, vy });
  }

  private moveRounds(seconds: number, mode: FormationName) {
    for (let i = this.rounds.length - 1; i >= 0; i--) {
      const round = this.rounds[i];
      const { sprite, vx, vy } = round;
      const from = { x: sprite.x, y: sprite.y };
      flyShot(sprite, vx, vy, seconds);
      if (round.missileAge !== undefined) round.missileAge += seconds;
      const intercept = catchingDrone(this.wing.drones, sprite, droneCatchRadius(mode));
      if (intercept >= 0) {
        this.wing.damage(intercept, this.droneContext);
        this.tally.caught++;
        sprite.destroy();
        this.rounds.splice(i, 1);
        continue;
      }
      const hit = shotHitsFighter(from, sprite, this.ship, fighterShotRadius);
      if (hit) this.tally.hits++;
      if (hit || shotOffscreen(sprite)) {
        sprite.destroy();
        this.rounds.splice(i, 1);
      }
    }
  }
}
