// How loud the sounds that warn of danger are, and how far the fighter's own noise drops under a hit.
// Edward, on the iPad's speakers (2026-12-24): the cannon covers the hit on his fighter, and enemy
// fire is too quiet. The measurements behind these numbers are in agents/m2-plan.md, piece 10.
import { cannonRules } from "./cannon-fire";
import { changedSliders, sliderDefaults, sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const soundLevels = {
  /** Shares of the shipped loudness, set by the sliders. */
  enemyFireShare: 0.7,
  fighterHitShare: 1.1,
  enemyHitShare: 0.7,
  explosionShare: 1.3,
  musicShare: 1.3,
  /** The player's two levels from Options, over all of the above: the music, and every other sound together. */
  musicMaster: 1,
  effectsMaster: 1,
};

/** How many times louder than its recorded level each of these is played. */
export const enemyFireGain = 2;
export const fighterHitGains = {
  playerHit: 2,
  // Already well over the cannon; the drop below makes the room it needs, and it stays under the super bomb.
  playerDown: 1,
  shield: 1,
} as const;
export type FighterHitCue = keyof typeof fighterHitGains;

/**
 * The recorded cannon and hits on the fighter (src/combat), chosen by Edward on 2026-12-28. Their files all peak
 * at the same level, so these set how loud each is: the cannon matches the one it replaced, and the hits stand
 * well over it, with a lost ship the longer and still under half the super bomb.
 */
export const cannonClip = { gain: 0.126, pitchSpread: 0.03 };
export const fighterHitClips = {
  playerHit: { sound: "hull-slam", gain: 0.5 },
  playerDown: { sound: "ship-lost", gain: 0.45 },
} as const;

/** A fall to `level` over `attack` seconds, a hold there, and a rise back over `release` seconds. */
export type Duck = { level: number; attack: number; hold: number; release: number };
const hitDuck: Duck = { level: 0.35, attack: 0.01, hold: 0.15, release: 0.15 };
/** What the fighter's weapons and the explosions do under each hit. */
export const fighterHitDucks: Record<FighterHitCue, Duck> = {
  playerHit: hitDuck,
  playerDown: { ...hitDuck, hold: 0.35 },
  shield: hitDuck,
};

export const isFighterHit = (cue: string): cue is FighterHitCue => Object.hasOwn(fighterHitGains, cue);

/**
 * A shot landing on an enemy that survives it (src/combat). Edward chose both by ear on 2026-12-28: a round
 * slamming into plate "for these smaller things that get hit", and a small explosion "for the bigger things".
 */
export const enemyHitSound = {
  /** The files all peak at the same level; these set them between the cannon and the explosions. */
  gains: { small: 0.32, large: 0.5 },
  /** Each is played up to this share higher or lower, on top of the versions taking turns. */
  pitchSpread: 0.05,
  /**
   * Seconds from one hit sound to the next for enemies of one size, however many bolts land at once. It is a
   * little under the time between cannon shots, so every shot that lands is heard, in step with the cannon
   * (Edward, 2026-12-28: "the rate doesn't match the rate of fire from my cannons", when this was the flash's 0.16 s).
   */
  everySeconds: 0.7 / cannonRules.shotsPerSecond,
};

/**
 * The explosions (src/combat): Edward's pick of 2026-12-30, one heavy blow and then the hull breaking up. The files
 * all peak at the same level, so these make a bigger ship plainly louder; before, small and large sounded alike on
 * a tablet's speaker (issue #199). The large one fills the range by itself, and only the super bomb, which
 * everything else drops under, stands over it.
 */
export type ExplosionSize = "small" | "medium" | "large";
export const explosionSound = {
  gains: { small: 0.55, medium: 0.8, large: 1 } satisfies Record<ExplosionSize, number>,
  /** Each is played up to this share higher or lower, on top of the versions taking turns. */
  pitchSpread: 0.05,
};

export const soundGroup = "Sound";
/** A share as the whole percentage its slider shows; 1.1 * 100 alone is a hair over 110, which Tune would call changed. */
const percent = (share: number) => Math.round(share * 100);
export const soundParams: SliderParam[] = [
  sliderParam("enemyFire", "Enemy fire", soundGroup, percent(soundLevels.enemyFireShare), 0, 200, 10, "%"),
  sliderParam("fighterHit", "Hits on your fighter", soundGroup, percent(soundLevels.fighterHitShare), 0, 200, 10, "%"),
  sliderParam("enemyHit", "Your hits on enemies", soundGroup, percent(soundLevels.enemyHitShare), 0, 200, 10, "%"),
  sliderParam("explosion", "Explosions", soundGroup, percent(soundLevels.explosionShare), 0, 200, 10, "%"),
  sliderParam("music", "Music", soundGroup, percent(soundLevels.musicShare), 0, 200, 10, "%"),
];

/** Every sound level as the game ships it. */
export const defaultSoundValues = (): SliderValues => sliderDefaults(soundParams);

/**
 * Makes the running game use these values, from the next sound on. Only tune mode calls this. The player's own
 * levels stand aside, so what is heard is what the sliders say.
 */
export function applySoundValues(values: SliderValues) {
  soundLevels.enemyFireShare = values.enemyFire / 100;
  soundLevels.fighterHitShare = values.fighterHit / 100;
  soundLevels.enemyHitShare = values.enemyHit / 100;
  soundLevels.explosionShare = values.explosion / 100;
  soundLevels.musicShare = values.music / 100;
  soundLevels.musicMaster = 1;
  soundLevels.effectsMaster = 1;
}

/** The sound levels that differ from the game's own. */
export const changedSoundParams = (values: SliderValues) => changedSliders(soundParams, values);
