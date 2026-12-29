// The route's own hazards, which belong to no enemy: the curtain gates, walls of cruise missiles launched from
// silos down nine lanes, with a two-lane gap to fly through. When each comes, and in what shape, is in
// src/meridian.ts; the silos are src/missile-silos.ts and the missiles src/handlers/cruise-handler.ts.
import { climbRules } from "../cruise-climb";
import type { Sway } from "../cruise-missile";
import { curtainLaunches } from "../curtain-shapes";
import type { FlightContext } from "../flight-context";
import { routeCurtains, type RouteCurtain } from "../meridian";
import { laneX, siloMouth, siloTimes } from "../missile-silos";

/** How fast a curtain dives, in pixels a second. It was 118 (Edward, 2026-12-29: "typically faster"). */
export const curtainSpeed = 200;

/** What the scene tells the curtain gates each route frame. */
export type CurtainFrame = {
  /** Seconds into the route, this frame and last frame. */
  elapsed: number;
  previousElapsed: number;
  /** While the patrol Warden is on screen no silo opens: a curtain due then is skipped, not saved up (issue #57). */
  wardenOnScreen: boolean;
};

/** A missile of a curtain already begun, with the seconds left until it launches. */
type Waiting = { curtain: RouteCurtain; lane: number; seconds: number; sway?: Sway };

/** Opens the silos of each curtain before its beat, then launches it from the beat on (src/curtain-shapes.ts). */
export class CurtainGates {
  private waiting: Waiting[] = [];
  /** The curtains whose silos opened, with the seconds since each lane's missile left. */
  private opened = new Map<RouteCurtain, Map<number, number>>();

  constructor(private readonly curtains: readonly RouteCurtain[] = routeCurtains) {}

  /** Starts a flight with every silo shut. */
  reset() {
    this.cancel();
    this.opened.clear();
  }

  /** Drops what is left of a curtain still launching, as when the shield clears the enemy's fire. */
  cancel() {
    this.waiting = [];
  }

  /** How the battery of `curtain` stands: whether its silos opened, and the seconds since each missile left. */
  battery(curtain: RouteCurtain): { launching: boolean; launched: ReadonlyMap<number, number> } {
    return { launching: this.opened.has(curtain), launched: this.opened.get(curtain) ?? new Map() };
  }

  step(seconds: number, { elapsed, previousElapsed, wardenOnScreen }: CurtainFrame, context: FlightContext) {
    for (const missile of this.waiting) missile.seconds -= seconds;
    for (const launched of this.opened.values()) for (const [lane, age] of launched) launched.set(lane, age + seconds);
    const passes = (time: number) => previousElapsed < time && elapsed >= time;
    for (const curtain of this.curtains) {
      if (passes(curtain.time - siloTimes.warn) && !wardenOnScreen) this.opened.set(curtain, new Map());
      // A curtain whose silos opened is launched whole, whatever arrives meanwhile.
      if (passes(curtain.time) && this.opened.has(curtain)) this.begin(curtain, context);
    }
    this.launchDue(elapsed, context);
  }

  private begin(curtain: RouteCurtain, context: FlightContext) {
    context.playIncoming();
    for (const { lane, delay, sway } of curtainLaunches(curtain.shape, curtain.gap, context.mirrored))
      this.waiting.push({ curtain, lane, seconds: delay, sway });
  }

  private launchDue(elapsed: number, context: FlightContext) {
    for (const { curtain, lane, seconds, sway } of this.waiting) {
      if (seconds > 0) continue;
      const silo = siloMouth(lane, elapsed - curtain.time, context.ship.x);
      context.cruiseMissile(laneX(lane), climbRules.diveY, 0, curtainSpeed, { sway, silo });
      this.opened.get(curtain)?.set(lane, 0);
    }
    this.waiting = this.waiting.filter(({ seconds }) => seconds > 0);
  }
}
