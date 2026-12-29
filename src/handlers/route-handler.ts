// The route's own hazards, which belong to no enemy: the curtain gates, a wall of cruise missiles
// launched down nine lanes on a district's beats with a two-lane gap to fly through. The missiles
// themselves are src/handlers/cruise-handler.ts. See agents/enemy-handlers-plan.md.
import { cruiseBody, type Sway } from "../cruise-missile";
import { closedLanes, curtainLaunches, gapPositions, type CurtainShape } from "../curtain-shapes";
import type { FlightContext } from "../flight-context";

/** Curtain missiles fly at this share of their listed speed. */
export const missileSpeedScale = 0.7;

/** Where the curtain's lanes lie, from the left edge. */
const firstLaneX = 20;
const laneSpacing = 40;
/** Seconds before a curtain fires when its chevrons warn of it, and how they look. */
const warningSeconds = 0.85;
const chevron = { colour: 0xff8080, alpha: 0.8, halfWidth: 4, top: 13, tip: 24 };
/** Where the curtain's missiles launch, just above the screen so they fly in whole, and how fast they fall. */
const launchY = -cruiseBody.halfHeight;
const curtainSpeed = 168 * missileSpeedScale;

/** What the scene tells the curtain gates each route frame. */
export type CurtainFrame = {
  /** The section's first gap position, or negative when it has no curtains. */
  gate: number;
  /** Seconds into the wave when each curtain fires; each moves the gap one lane along. */
  beats: readonly number[];
  /** The shape of each of those curtains. */
  shapes: readonly CurtainShape[];
  /** Seconds into the current wave, this frame and last frame. */
  waveTime: number;
  lastWaveTime: number;
  /** While the patrol Warden is on screen the gates pause: a curtain due then is skipped, not saved up (issue #57). */
  wardenOnScreen: boolean;
};

/** A missile of a curtain already begun, with the seconds left until it launches. */
type Waiting = { x: number; seconds: number; sway?: Sway };

const laneX = (lane: number) => firstLaneX + lane * laneSpacing;

/**
 * Warns of each curtain with chevrons over its lanes, then launches it from its beat on: a row all at
 * once, the other shapes a few missiles at a time (src/curtain-shapes.ts).
 */
export class CurtainGates {
  private waiting: Waiting[] = [];

  /** Drops what is left of a curtain still launching: as a flight starts, and when the enemy's fire is cleared. */
  reset() {
    this.waiting = [];
  }

  step(seconds: number, frame: CurtainFrame, context: FlightContext) {
    for (const missile of this.waiting) missile.seconds -= seconds;
    if (frame.gate >= 0 && !frame.wardenOnScreen) this.stepBeats(frame, context);
    // A curtain once begun is finished, whatever arrives meanwhile: half a wall would hide where its gap is.
    this.launchDue(context);
  }

  private stepBeats(frame: CurtainFrame, context: FlightContext) {
    for (const [index, beat] of frame.beats.entries()) {
      const gap = (frame.gate + index) % gapPositions;
      if (frame.waveTime >= beat - warningSeconds && frame.waveTime < beat) drawChevrons(gap, context);
      if (frame.lastWaveTime < beat && frame.waveTime >= beat) {
        context.playIncoming();
        for (const { lane, delay, sway } of curtainLaunches(frame.shapes[index], gap, context.mirrored))
          this.waiting.push({ x: laneX(lane), seconds: delay, sway });
      }
    }
  }

  private launchDue(context: FlightContext) {
    for (const { x, seconds, sway } of this.waiting)
      if (seconds <= 0) context.cruiseMissile(x, launchY, 0, curtainSpeed, sway);
    this.waiting = this.waiting.filter(({ seconds }) => seconds > 0);
  }
}

function drawChevrons(gap: number, context: FlightContext) {
  const ink = context.stageInk;
  ink.lineStyle(1, chevron.colour, chevron.alpha);
  for (const lane of closedLanes(gap)) {
    const x = laneX(lane);
    ink
      .lineBetween(x - chevron.halfWidth, chevron.top, x, chevron.tip)
      .lineBetween(x, chevron.tip, x + chevron.halfWidth, chevron.top);
  }
}
