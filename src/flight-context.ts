import type { EnemyHitSize } from "./combat-clips";
import type Phaser from "phaser";
import type { CruiseCourse } from "./cruise-missile";
import type { Cue, Hull } from "./impact";
import type { BlastClass } from "./phosphor";
import type { obstacleField, Point } from "./valley";

type Image = Phaser.GameObjects.Image;

/** Finds where a move from one point to another first meets the valley's terrain. */
export type TerrainContact = ReturnType<typeof obstacleField>["firstContact"];

/**
 * The scene's services that every enemy shares: where the fighter is, moving on screen, scoring,
 * explosions and missile locks. The flight scene implements it, and each enemy handler receives it
 * (see agents/enemy-handlers-plan.md). Members join when the first handler needs them.
 */
export type FlightContext = {
  /** The fighter. */
  readonly ship: Point;
  /** Flips with each new wave, so that wave's enemies enter from the other side. */
  readonly mirrored: boolean;
  /** Moves an enemy; a visible one that strikes the terrain bursts there, hides and loses its locks. */
  moveEnemy(actor: Image, to: Point, entering: boolean, contact: TerrainContact): void;
  /** Drops `actor` from missile locks, missile targets and drone locks. */
  invalidateTarget(actor: Image): void;
  /** The ink the scene clears each frame for enemy effects drawn over the ground: shadows, blades, health bars. */
  readonly stageInk: Phaser.GameObjects.Graphics;
  /** Plays a combat audio cue. */
  cue(kind: Cue): void;
  /** Counts a blade or beam striking the fighter, with its burst and cue. */
  fighterStruck(source: "blade" | "beam"): void;
  /** Makes `actor` a target for missiles, drones and the lock overlay. */
  addActor(actor: Image): void;
  /** Stops `sprites` being targets; they keep any locks until those are dropped separately. */
  removeActors(sprites: readonly Image[]): void;
  /** Draws a soft ground shadow centred on (`x`, `y`) for this frame. */
  groundShadow(x: number, y: number, width: number, height: number): void;
  /** Ends any hit flash on `actor`, as when a hidden enemy is relaunched. */
  clearFlash(actor: Image): void;
  /** Fires an enemy round from (`x`, `y`) with velocity (`vx`, `vy`) in playfield pixels a second. */
  enemyShot(x: number, y: number, vx: number, vy: number): void;
  /** Launches an enemy missile from (`x`, `y`) with velocity (`vx`, `vy`), its sprite turned by `rotation` radians. */
  enemyMissile(x: number, y: number, vx: number, vy: number, rotation: number): void;
  /** Launches a cruise missile from (`x`, `y`) at (`vx`, `vy`): an enemy that can be shot down. `course` has it sway, or climb out of a silo first. */
  cruiseMissile(x: number, y: number, vx: number, vy: number, course?: CruiseCourse): void;
  /** Where an enemy flying to `point` is drawn: pushed away from a patrol Warden it fears (src/warden-fear.ts). */
  fearPush(point: Point): Point;
  /** Whether an enemy at `point` holds its fire because a patrol Warden is near. */
  holdsFire(point: Point): boolean;
  /** The sound of an enemy firing. */
  playIncoming(): void;
  /** The sound of a shot landing on an enemy of this size that survives it. `flashHull` plays it too. */
  playEnemyHit(size: EnemyHitSize): void;
  /** Shows and sounds a hit `actor` survived: `hull`'s brief flash, or `hull` itself if it has no flash texture. */
  flashHull(actor: Image, hull: string): void;
  addScore(points: number): void;
  /** Counts a downed Warden, patrol or Super Warden, for the debrief. */
  countWarden(): void;
  /** Counts a kill in the debrief without an explosion, as when a Bastion's last gun falls. */
  recordKill(kind: string): void;
  /** A phosphor blast of `kind` at (`x`, `y`) alone: no sound, fragments or kill count. */
  blast(x: number, y: number, kind: BlastClass): void;
  /** Drops the next power-up chip at (`x`, `y`), kept on screen, drifting toward the centre. */
  dropChip(x: number, y: number): void;
  /** Explodes at (`x`, `y`) with `hull`'s sound and fragments, and counts the kill as `kind`. */
  explode(x: number, y: number, hull: Hull, kind?: BlastClass): void;
};
