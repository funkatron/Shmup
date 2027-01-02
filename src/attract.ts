// Attract mode: left alone, the title gives way to the demo and then the high scores, comes back, gives way to the
// lessons, and comes back again (M3, pieces 11 and 13; Edward, 2026-12-31: "Title, demo flight and high score in
// turn"; 2027-01-01: "keep the demo/teaching mode as a secondary part"; and 2027-01-02, of the lessons: "separate it
// from the gameplay ... with going back to the title screen"). Any button, key or tap goes back to the title.
import type { PadInput } from "./actions";
import type { DistrictId } from "./meridian";
import { padDirection } from "./steering";
import type { Loadout } from "./tuning";

/** How long each part has the screen. `titleAgain` is the title between the demo and the lessons. */
const phaseSeconds = { title: 20, demo: 45, score: 8, titleAgain: 20, lessons: 30 };
export type AttractPhase = keyof typeof phaseSeconds;
/** The parts that are flights: the pilot's own, and the one that teaches. */
export type AttractFlight = "demo" | "lessons";
/** The part that comes after each. */
export const following: Record<AttractPhase, AttractPhase> = {
  title: "demo",
  demo: "score",
  score: "titleAgain",
  titleAgain: "lessons",
  lessons: "title",
};
/** Kept under any sum of frame times that should have come to exactly a phase's length. */
const rounding = 1e-6;

export type AttractState = { phase: AttractPhase; seconds: number };
export const attractStart = (phase: AttractPhase): AttractState => ({ phase, seconds: 0 });

/** Attract mode `seconds` later. */
export function stepAttract(state: AttractState, seconds: number, anyInput: boolean): AttractState {
  if (anyInput) return attractStart("title");
  const shown = state.seconds + seconds;
  const over = shown >= phaseSeconds[state.phase] - rounding;
  return over ? attractStart(following[state.phase]) : { phase: state.phase, seconds: shown };
}

/** The districts the pilot's demo opens in, in turn. The valley's walls are left out: the pilot does not see them. */
export const demoStops: readonly DistrictId[] = ["port", "yard", "reactor", "crown"];
/** Where the demo opens the time after `showing` others. */
export const demoStop = (showing: number): DistrictId => demoStops[showing % demoStops.length];
/** What the pilot flies with, whatever Options says of lives. */
export const demoLoadout: Loadout = { cannon: 3, missiles: 3, drones: 2 };
export const demoLives = 3;

/** Whether anything at all has been pressed: a controller's buttons or stick, any key, or a tap anywhere. */
export class AnyInput {
  private pressed = false;

  listen(window: EventTarget, signal: AbortSignal) {
    this.pressed = false;
    for (const name of ["keydown", "pointerdown"])
      window.addEventListener(name, () => (this.pressed = true), { signal });
  }

  /** Since it was last asked. */
  read(pad: PadInput | null | undefined) {
    const stick = padDirection(pad);
    const held = Boolean(pad?.buttons.some(({ pressed }) => pressed)) || stick.x !== 0 || stick.y !== 0;
    const any = this.pressed || held;
    this.pressed = false;
    return any;
  }
}
