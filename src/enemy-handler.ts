import type Phaser from "phaser";
import type { FlightContext } from "./flight-context";

/**
 * One enemy kind's state and its response to hits (see agents/enemy-handlers-plan.md). The scene
 * asks each handler in a fixed order whether it owns a struck actor; that order is behaviour.
 * Members join when the first handler needs them. `reset` and `step` join once every enemy's frame
 * step has moved and their shapes have settled; the striker handler has the first of each.
 */
export type EnemyHandler = {
  /** True if `actor` is one of this handler's sprites. */
  owns(actor: Phaser.GameObjects.Image): boolean;
  /** Applies a hit to an actor this handler owns. The scene has already counted the hit. */
  hit(actor: Phaser.GameObjects.Image, damage: number, context: FlightContext): void;
};
