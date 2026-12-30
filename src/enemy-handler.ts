import type Phaser from "phaser";
import type { FlightContext } from "./flight-context";
import { survivalRules } from "./survival";

/** Half the width and height of a box centred on an enemy's sprite. */
export type HitArea = { readonly halfWidth: number; readonly halfHeight: number };

/** The middle of a hit area: `share` of it each way, the part the fighter must touch to strike the hull. */
export const coreArea = ({ halfWidth, halfHeight }: HitArea, share = survivalRules.contactCore): HitArea => ({
  halfWidth: halfWidth * share,
  halfHeight: halfHeight * share,
});

// The lock brackets sit a little outside the hit area, and never shorter than a small ship.
const bracketWidthMargin = 4;
const bracketHeightMargin = 2;
const shortestBracketHalfHeight = 11;

/** The lock brackets for an enemy whose handler does not size its own. */
export function standardLockBrackets(area: HitArea, actor: Phaser.GameObjects.Image): HitArea {
  return {
    halfWidth: area.halfWidth + bracketWidthMargin,
    halfHeight: Math.max(shortestBracketHalfHeight, actor.displayHeight / 2 + bracketHeightMargin),
  };
}

/** The lock brackets for an enemy whose sprite is not what is drawn: a margin around its hit area. */
export const lockBracketsAround = ({ halfWidth, halfHeight }: HitArea): HitArea => ({
  halfWidth: halfWidth + bracketWidthMargin,
  halfHeight: Math.max(shortestBracketHalfHeight, halfHeight + bracketHeightMargin),
});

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
  /** The hit area of an actor this handler owns, centred on the sprite, in playfield pixels. */
  hitArea(actor: Phaser.GameObjects.Image): HitArea;
  /** The missile lock brackets around an actor this handler owns, if not `standardLockBrackets`. */
  lockBrackets?(actor: Phaser.GameObjects.Image): HitArea;
  /**
   * The part of an actor this handler owns that the fighter can fly into, centred on the sprite. Left out
   * for ground guns; undefined while the actor cannot be touched yet.
   */
  contactArea?(actor: Phaser.GameObjects.Image): HitArea | undefined;
  /** Whether an actor this handler owns is hidden: no missile locks on to it and no drone goes after it. */
  hidden?(actor: Phaser.GameObjects.Image): boolean;
  /** Applies a hit to an actor this handler owns. The scene has already counted the hit. */
  hit(actor: Phaser.GameObjects.Image, damage: number, context: Context): void;
};
