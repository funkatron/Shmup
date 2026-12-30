// The shapes a curtain of cruise missiles falls in, each a wall across nine lanes with a two-lane gap
// (issue #204). Edward, 2026-12-28: "It also might give us an opportunity to try different formations
// and shapes." He chose all four new ones: spiral, V wedge, staggered rows and diagonal sweep. The
// straight row stays as the fifth, and the funnel, a wedge the other way up, is the sixth (his request of
// 2026-12-29 to vary them more). That day he also asked to "take some inspiration from galaga and Gyruss for
// scouts and missiles": the swoop is a wall that slides from side to side as one, like a Galaga formation, so
// its gap moves; the braid's neighbouring lanes sway against each other, so the wall twists as it comes.
// Which district uses which is in src/meridian.ts.
import type { Sway } from "./cruise-missile";

export type CurtainShape = "row" | "wedge" | "funnel" | "stagger" | "diagonal" | "spiral" | "swoop" | "braid";

/** One missile of a curtain: its lane, how many seconds after the beat it launches, and its sideways sway. */
export type CurtainLaunch = { lane: number; delay: number; sway?: Sway };

/** The curtain's lanes, counted from the left edge, and the number of positions its gap can take. */
export const curtainLanes = 9;
export const gapPositions = 8;

/** Seconds between one lane's launch and the next lane's. */
const wedgeStep = 0.18;
const diagonalStep = 0.14;
const spiralStep = 0.12;
/** Seconds between the two staggered rows. */
const staggerSeconds = 0.6;
/** The spiral's sway: three quarters of a lane either way, each lane a little ahead of the one before, so the wall corkscrews. */
const spiralSway = { reach: 30, period: 1.6, phaseStep: 0.7 };

/** The swoop's sway: the whole wall together, more than a lane either way. */
const swoopSway = { reach: 46, period: 2.6 };
/** The braid's sway: small, so the gap between two lanes swaying apart and together stays wide enough to fly. */
const braidSway = { reach: 14, period: 1.3 };

/** The lanes a curtain fills when its gap is lanes `gap` and `gap + 1`. */
export const closedLanes = (gap: number) =>
  Array.from({ length: curtainLanes }, (_, lane) => lane).filter((lane) => lane !== gap && lane !== gap + 1);

/** How many lanes `lane` is from the nearer lane of the gap. */
const lanesFromGap = (lane: number, gap: number) => (lane < gap ? gap - lane : lane - (gap + 1));

/** How many lanes the farthest one is from the gap. */
const farthestLane = (gap: number) => Math.max(lanesFromGap(0, gap), lanesFromGap(curtainLanes - 1, gap));

/** The missiles of one curtain. `mirrored` sweeps a diagonal from the right instead of the left. */
export function curtainLaunches(shape: CurtainShape, gap: number, mirrored = false): CurtainLaunch[] {
  return closedLanes(gap).map((lane) => {
    switch (shape) {
      case "row":
        return { lane, delay: 0 };
      case "wedge":
        return { lane, delay: wedgeStep * lanesFromGap(lane, gap) };
      case "funnel":
        return { lane, delay: wedgeStep * (farthestLane(gap) - lanesFromGap(lane, gap)) };
      case "stagger":
        return { lane, delay: lane % 2 === 0 ? 0 : staggerSeconds };
      case "diagonal":
        return { lane, delay: diagonalStep * (mirrored ? curtainLanes - 1 - lane : lane) };
      case "swoop":
        return { lane, delay: 0, sway: { ...swoopSway, phase: mirrored ? Math.PI : 0 } };
      case "braid":
        return { lane, delay: 0, sway: { ...braidSway, phase: lane % 2 === 0 ? 0 : Math.PI } };
      case "spiral": {
        const { reach, period, phaseStep } = spiralSway;
        return { lane, delay: spiralStep * lane, sway: { reach, period, phase: phaseStep * lane } };
      }
    }
  });
}
