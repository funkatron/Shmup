// Attract mode: left alone, the title gives way to the demo, then to the high score, and comes back (M3, piece 11;
// Edward, 2026-12-31: "Title, demo flight and high score in turn"). Any button, key or tap goes back to the title.
import type { PadInput } from "./actions";
import { padDirection } from "./steering";

/** How long each part has the screen. */
const phaseSeconds = { title: 20, demo: 45, score: 8 };
export type AttractPhase = keyof typeof phaseSeconds;
const following: Record<AttractPhase, AttractPhase> = { title: "demo", demo: "score", score: "title" };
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
