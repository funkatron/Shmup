// The route's own hazards, which belong to no enemy: the curtain gates, a wall of cruise missiles
// launched down nine lanes on a district's beats with a two-lane gap to fly through. The missiles
// themselves are src/handlers/cruise-handler.ts. See agents/enemy-handlers-plan.md.
import type { FlightContext } from "../flight-context";

/** Curtain missiles fly at this share of their listed speed. */
export const missileSpeedScale = 0.7;

/** The curtain's lanes, from the left edge, and the number of gap positions it cycles through. */
const lanes = 9;
const firstLaneX = 20;
const laneSpacing = 40;
const gapPositions = 8;
/** Seconds before a curtain fires when its chevrons warn of it, and how they look. */
const warningSeconds = 0.85;
const chevron = { colour: 0xff8080, alpha: 0.8, halfWidth: 4, top: 13, tip: 24 };
/** Where the curtain's missiles leave the top of the screen, and how fast they fall. */
const launchY = 14;
const curtainSpeed = 168 * missileSpeedScale;

/** What the scene tells the curtain gates each route frame. */
export type CurtainFrame = {
  /** The section's first gap position, or negative when it has no curtains. */
  gate: number;
  /** Seconds into the wave when each curtain fires; each moves the gap one lane along. */
  beats: readonly number[];
  /** Seconds into the current wave, this frame and last frame. */
  waveTime: number;
  lastWaveTime: number;
  /** While the patrol Warden is on screen the gates pause: a curtain due then is skipped, not saved up (issue #57). */
  wardenOnScreen: boolean;
};

/** Warns of each curtain with chevrons over its lanes, then fires it as its beat passes. */
export function stepCurtainGates(frame: CurtainFrame, context: FlightContext) {
  if (frame.gate < 0 || frame.wardenOnScreen) return;
  for (const [index, beat] of frame.beats.entries()) {
    const gap = (frame.gate + index) % gapPositions;
    const closed = (lane: number) => lane !== gap && lane !== gap + 1;
    if (frame.waveTime >= beat - warningSeconds && frame.waveTime < beat) {
      const ink = context.stageInk;
      ink.lineStyle(1, chevron.colour, chevron.alpha);
      for (let lane = 0; lane < lanes; lane++) {
        if (!closed(lane)) continue;
        const x = firstLaneX + lane * laneSpacing;
        ink
          .lineBetween(x - chevron.halfWidth, chevron.top, x, chevron.tip)
          .lineBetween(x, chevron.tip, x + chevron.halfWidth, chevron.top);
      }
    }
    if (frame.lastWaveTime < beat && frame.waveTime >= beat) {
      context.playIncoming();
      for (let lane = 0; lane < lanes; lane++)
        if (closed(lane)) context.cruiseMissile(firstLaneX + lane * laneSpacing, launchY, 0, curtainSpeed);
    }
  }
}
