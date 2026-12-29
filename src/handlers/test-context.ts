// Test doubles for enemy handler tests: a FlightContext that records what a handler asked of the
// scene, its stage-ink drawing included, and a stand-in for a Phaser image with only the members
// handlers use.
import type Phaser from "phaser";
import type { FlightContext } from "../flight-context";
import { fearPush, holdsFire, noWardenFear, type WardenFear } from "../warden-fear";

export type FakeSprite = {
  x: number;
  y: number;
  visible: boolean;
  texture: string;
  rotation: number;
  scale: number;
  scaleX: number;
  scaleY: number;
  depth: number;
  alpha: number;
  /** The texture's width, as Phaser reports it before scaling. */
  width: number;
  displayHeight: number;
  flipX: boolean;
  /** Set once the sprite has been destroyed. */
  destroyed: boolean;
  /** The last tint set, white until then. */
  tint: number;
};

/** A sprite stand-in, typed as the Phaser image handlers receive. */
export function fakeSprite(x = 0, y = 0): Phaser.GameObjects.Image & FakeSprite {
  const sprite = {
    x,
    y,
    visible: true,
    texture: "",
    rotation: 0,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    depth: 0,
    alpha: 1,
    width: 48,
    displayHeight: 40,
    flipX: false,
    destroyed: false,
    tint: 0xffffff,
    setTintFill(tint: number) {
      sprite.tint = tint;
      return sprite;
    },
    setTint(tint: number) {
      sprite.tint = tint;
      return sprite;
    },
    destroy() {
      sprite.destroyed = true;
    },
    setVisible(visible: boolean) {
      sprite.visible = visible;
      return sprite;
    },
    setFlipX(flip: boolean) {
      sprite.flipX = flip;
      return sprite;
    },
    setTexture(key: string) {
      sprite.texture = key;
      return sprite;
    },
    setPosition(x: number, y: number) {
      sprite.x = x;
      sprite.y = y;
      return sprite;
    },
    setRotation(rotation: number) {
      sprite.rotation = rotation;
      return sprite;
    },
    setScale(scale: number, scaleY = scale) {
      sprite.scale = scale;
      sprite.scaleX = scale;
      sprite.scaleY = scaleY;
      return sprite;
    },
    setDepth(depth: number) {
      sprite.depth = depth;
      return sprite;
    },
    setAlpha(alpha: number) {
      sprite.alpha = alpha;
      return sprite;
    },
  };
  return sprite as unknown as Phaser.GameObjects.Image & FakeSprite;
}

/** Graphics whose drawing calls land in `calls` as "ink.<method>", chaining like Phaser's. */
export function recordingInk(calls: unknown[][]): Phaser.GameObjects.Graphics {
  const ink: Phaser.GameObjects.Graphics = new Proxy({} as Phaser.GameObjects.Graphics, {
    get:
      (_, method) =>
      (...args: unknown[]) => {
        calls.push(["ink." + String(method), ...args]);
        return ink;
      },
  });
  return ink;
}

/**
 * A context whose calls land in `calls`, one entry per call: the member's name and arguments. With
 * `fear`, a patrol Warden is feared at full strength there; without it no enemy fears anything.
 */
export function recordingContext(ship = { x: 180, y: 400 }, fear: WardenFear = noWardenFear) {
  const calls: unknown[][] = [];
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push([name, ...args]);
    };
  const stageInk = recordingInk(calls);
  const context: FlightContext = {
    ship,
    mirrored: false,
    stageInk,
    cue: record("cue"),
    fighterStruck: record("fighterStruck"),
    moveEnemy: record("moveEnemy"),
    invalidateTarget: record("invalidateTarget"),
    addActor: record("addActor"),
    removeActors: record("removeActors"),
    groundShadow: record("groundShadow"),
    clearFlash: record("clearFlash"),
    enemyShot: record("enemyShot"),
    enemyMissile: record("enemyMissile"),
    cruiseMissile: record("cruiseMissile"),
    playIncoming: record("playIncoming"),
    playEnemyHit: record("playEnemyHit"),
    fearPush: (point) => fearPush(point, fear),
    holdsFire: (point) => holdsFire(point, fear),
    flashHull: record("flashHull"),
    addScore: record("addScore"),
    countWarden: record("countWarden"),
    recordKill: record("recordKill"),
    blast: record("blast"),
    dropChip: record("dropChip"),
    explode: record("explode"),
  };
  return { context, calls };
}
