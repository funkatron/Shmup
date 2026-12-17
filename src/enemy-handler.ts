import type Phaser from "phaser";
import type { FlightContext } from "./flight-context";

/**
 * One enemy kind's state and its response to hits (see agents/enemy-handlers-plan.md). The scene
 * asks each handler in a fixed order whether it owns a struck actor; that order is behaviour.
 * `Context` is what its hit needs from the scene: every enemy's needs, or more for the Super Warden.
 * Each handler's `reset` and `step` stay its own: they take different inputs and run at different
 * points of the frame.
 */
export type EnemyHandler<Context extends FlightContext = FlightContext> = {
  /** True if `actor` is one of this handler's sprites. */
  owns(actor: Phaser.GameObjects.Image): boolean;
  /** Applies a hit to an actor this handler owns. The scene has already counted the hit. */
  hit(actor: Phaser.GameObjects.Image, damage: number, context: Context): void;
};
