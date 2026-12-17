// Test doubles for enemy handler tests: a FlightContext that records what a handler asked of the
// scene, and a stand-in for a Phaser image with only the members handlers use.
import type Phaser from "phaser";
import type { FlightContext } from "../flight-context";

export type FakeSprite = { x: number; y: number; visible: boolean; texture: string };

/** A sprite stand-in, typed as the Phaser image handlers receive. */
export function fakeSprite(x = 0, y = 0): Phaser.GameObjects.Image & FakeSprite {
  const sprite = {
    x,
    y,
    visible: true,
    texture: "",
    setVisible(visible: boolean) {
      sprite.visible = visible;
      return sprite;
    },
  };
  return sprite as unknown as Phaser.GameObjects.Image & FakeSprite;
}

/** A context whose calls land in `calls`, one entry per call: the member's name and arguments. */
export function recordingContext(ship = { x: 180, y: 400 }) {
  const calls: unknown[][] = [];
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push([name, ...args]);
    };
  const context: FlightContext = {
    ship,
    mirrored: false,
    moveEnemy: record("moveEnemy"),
    invalidateTarget: record("invalidateTarget"),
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
