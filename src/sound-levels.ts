// How loud the sounds that warn of danger are, and how far the fighter's own noise drops under a hit.
// Edward, on the iPad's speakers (2026-12-24): the cannon covers the hit on his fighter, and enemy
// fire is too quiet. The measurements behind these numbers are in agents/m2-plan.md, piece 10.
import { changedSliders, sliderDefaults, sliderParam, type SliderParam, type SliderValues } from "./slider-param";

export const soundLevels = {
  /** Shares of the shipped loudness, set by the sliders. */
  enemyFireShare: 1,
  fighterHitShare: 1,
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

export const soundGroup = "Sound";
export const soundParams: SliderParam[] = [
  sliderParam("enemyFire", "Enemy fire", soundGroup, soundLevels.enemyFireShare * 100, 0, 200, 10, "%"),
  sliderParam("fighterHit", "Hits on your fighter", soundGroup, soundLevels.fighterHitShare * 100, 0, 200, 10, "%"),
];

/** Every sound level as the game ships it. */
export const defaultSoundValues = (): SliderValues => sliderDefaults(soundParams);

/** Makes the running game use these values, from the next sound on. Only tune mode calls this. */
export function applySoundValues(values: SliderValues) {
  soundLevels.enemyFireShare = values.enemyFire / 100;
  soundLevels.fighterHitShare = values.fighterHit / 100;
}

/** The sound levels that differ from the game's own. */
export const changedSoundParams = (values: SliderValues) => changedSliders(soundParams, values);
