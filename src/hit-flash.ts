// How an enemy shows a hit: its own colours light up for a moment, then stay normal for a moment, however
// fast the hits come. Under steady fire it pulses and keeps its shape, where a flash for every hit left it
// white the whole time (Edward, 2026-12-28). Each hit still has its own spark where the shot lands.

export const hitFlashRules = {
  /** Seconds a hull stays lit. */
  litSeconds: 0.05,
  /** Seconds from the start of one flash until another can start. */
  everySeconds: 0.16,
};

/** How far a lit colour moves toward white, from 0 to 1. The Super Warden fills the screen, so it moves less. */
export const hitLift = { usual: 0.4, superWarden: 0.16 };

/** `color` moved `share` of the way to white. */
export function lift(color: number, share: number): number {
  const channel = (shift: number) => {
    const value = (color >> shift) & 0xff;
    return Math.round(value + (0xff - value) * share) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

/** The enemies hit lately, each with the seconds since its flash began. */
export class HitFlashes<Actor> {
  private ages = new Map<Actor, number>();

  /** Notes a hit, starting a flash if one is due, and returns whether `actor` is lit now. */
  hit(actor: Actor): boolean {
    if (!this.ages.has(actor)) this.ages.set(actor, 0);
    return this.lit(actor);
  }

  lit(actor: Actor): boolean {
    const age = this.ages.get(actor);
    return age !== undefined && age < hitFlashRules.litSeconds;
  }

  /** Moves time on, calling `unlight` for each enemy whose flash ends. */
  step(seconds: number, unlight: (actor: Actor) => void) {
    for (const [actor, age] of this.ages) {
      const wasLit = this.lit(actor);
      if (age + seconds >= hitFlashRules.everySeconds) this.ages.delete(actor);
      else this.ages.set(actor, age + seconds);
      if (wasLit && !this.lit(actor)) unlight(actor);
    }
  }

  /** Forgets one enemy's flash, or every one. */
  clear(actor?: Actor) {
    if (actor === undefined) this.ages.clear();
    else this.ages.delete(actor);
  }
}
