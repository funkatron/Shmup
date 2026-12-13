// A playtest frame meter, shown only with ?tune: frames per second, the slowest frame of each
// second, and the slowest seconds of the flight with their route time, for pasting in chat.
import { routeSection } from "./meridian";

/** A frame at or past two 60 Hz frames is a visible hitch. */
export const slowFrameMs = 34;
// Longer gaps come from a hidden tab or a paused page, not from drawing.
const ignoredFrameMs = 1000;

/** The route second recorded while the opening fly-in plays, before the route clock starts. */
export const arrivalSecond = -1;

export type SecondSample = { routeSecond: number; frames: number; worstMs: number };

export class FrameMeter {
  /** The most recent completed second, or undefined before the first one. */
  lastSecond?: SecondSample;
  private elapsedMs = 0;
  private frames = 0;
  private worstMs = 0;
  private worstAt = 0;
  private slow: SecondSample[] = [];

  constructor(private readonly keep = 24) {}

  /** Adds one frame's duration, at the route time the frame drew. */
  record(frameMs: number, routeSecond: number) {
    if (!(frameMs > 0) || frameMs >= ignoredFrameMs) return;
    this.elapsedMs += frameMs;
    this.frames++;
    if (frameMs > this.worstMs) {
      this.worstMs = frameMs;
      this.worstAt = routeSecond;
    }
    if (this.elapsedMs < 1000) return;
    const sample = { routeSecond: Math.floor(this.worstAt), frames: this.frames, worstMs: Math.round(this.worstMs) };
    this.lastSecond = sample;
    // Classify on the exact time; the sample keeps a rounded value for display.
    if (this.worstMs >= slowFrameMs) this.remember(sample);
    this.elapsedMs = this.frames = this.worstMs = 0;
  }

  /** The slowest seconds so far, in route order. */
  slowMoments() {
    return [...this.slow].sort((a, b) => a.routeSecond - b.routeSecond);
  }

  private remember(sample: SecondSample) {
    this.slow.push(sample);
    this.slow.sort((a, b) => b.worstMs - a.worstMs);
    this.slow.length = Math.min(this.slow.length, this.keep);
  }
}

const strings = {
  heading: `Slow moments (a frame of ${slowFrameMs} ms or more):`,
  none: `Slow moments (a frame of ${slowFrameMs} ms or more): none`,
  moment: (place: string, frames: number, worstMs: number) => `- ${place}: ${frames} fps, slowest frame ${worstMs} ms`,
  span: (place: string, frames: number, worstMs: number) =>
    `- ${place}: as low as ${frames} fps, slowest frame ${worstMs} ms`,
  arrival: "opening fly-in",
  crossing: (from: string, to: string) => `${from} to ${to}`,
  readout: (frames: number, worstMs: number) => `${frames} fps · ${worstMs} ms`,
};

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

type Span = { first: number; last: number; seconds: number; frames: number; worstMs: number };

// Slow seconds in a row are one hitch, so they read as one line.
function joinSpans(moments: SecondSample[]) {
  const spans: Span[] = [];
  for (const { routeSecond, frames, worstMs } of moments) {
    const previous = spans.at(-1);
    // The fly-in joins only with the fly-in; route seconds join when they follow each other.
    const sameKind = previous && (previous.first === arrivalSecond) === (routeSecond === arrivalSecond);
    if (previous && sameKind && routeSecond - previous.last <= 1) {
      previous.last = routeSecond;
      previous.seconds++;
      previous.frames = Math.min(previous.frames, frames);
      previous.worstMs = Math.max(previous.worstMs, worstMs);
    } else spans.push({ first: routeSecond, last: routeSecond, seconds: 1, frames, worstMs });
  }
  return spans;
}

function place({ first, last }: Span) {
  if (first === arrivalSecond) return strings.arrival;
  const time = first === last ? clock(first) : `${clock(first)}–${clock(last)}`;
  const from = routeSection(first).sector;
  const to = routeSection(last).sector;
  return `${time} ${from === to ? from : strings.crossing(from, to)}`;
}

/** The lines that go into Copy values. */
export function slowMomentLines(moments: SecondSample[]) {
  if (moments.length === 0) return [strings.none];
  return [
    strings.heading,
    ...joinSpans(moments).map((span) =>
      span.seconds === 1
        ? strings.moment(place(span), span.frames, span.worstMs)
        : strings.span(place(span), span.frames, span.worstMs),
    ),
  ];
}

/** The header readout for one second. */
export function frameReadout({ frames, worstMs }: SecondSample) {
  return strings.readout(frames, worstMs);
}
