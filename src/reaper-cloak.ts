// A cloaked Reaper. Edward, 2026-12-28: Reapers "at first move slowly onto the play field, but be cloaked, sort
// of like in the movie Predator ... If you're really paying attention, you can see them. Because there is sort of
// a distortion in their transparency." So the hull is drawn as nested layers of clear glass whose edges
// ripple against each other, with a glint that runs along them. Nothing behind it is really bent: that would need a shader, and its
// cost on the iPad is not known.
import type Phaser from "phaser";

/** Half the folded hull's width at heights down it, tail first, both in hundredths of its drawn width. */
const outline = [
  [-46, 7],
  [-42, 23],
  [-37, 34],
  [-26, 26],
  [-14, 18],
  [0, 13],
  [14, 10],
  [28, 5.5],
  [43, 0],
] as const;

/** Half the folded hull's width at `height`, in the same units; 0 outside it. */
export function cloakHalfWidth(height: number): number {
  for (let i = 1; i < outline.length; i++) {
    const [top, a] = outline[i - 1];
    const [bottom, b] = outline[i];
    if (height >= top && height <= bottom) return a + ((b - a) * (height - top)) / (bottom - top);
  }
  return 0;
}

const top = outline[0][0];
const bottom = outline[outline.length - 1][0];
/** Steps down the hull at which each edge is drawn. */
const steps = 22;
/** How far an edge ripples to each side, in the outline's units. */
const ripple = 4;
/** The nested layers, outermost first: their share of the hull's width, and their tint and its opacity. */
const layers = [
  { share: 1, tint: 0x02060c, opacity: 0.34 },
  { share: 0.7, tint: 0xa9d4ff, opacity: 0.1 },
  { share: 0.36, tint: 0x02060c, opacity: 0.3 },
] as const;
const glint = 0xe6f4ff;

/** How far a layer's edge has rippled at `height`, `time` seconds in. Neighbouring layers move against each other. */
export const cloakRipple = (height: number, time: number, layer: number) =>
  ripple * Math.sin(height * 0.16 + time * (layer % 2 ? -4.6 : 5.2) + layer * 2.1);

/** Draws the shimmer of a hull `width` pixels wide at (`x`, `y`). `strength` is 1 for the usual look, 0 for none. */
export function drawCloak(
  ink: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  time: number,
  strength: number,
) {
  if (strength <= 0) return;
  const scale = width / 100;
  layers.forEach(({ share, tint, opacity }, layer) => {
    const edge = (side: number) =>
      Array.from({ length: steps + 1 }, (_, i) => {
        const height = top + ((bottom - top) * i) / steps;
        const half = cloakHalfWidth(height) * share;
        // The ripple dies away at the nose, where the hull is a point.
        const moved = cloakRipple(height, time, layer) * Math.min(1, half / 8);
        return { x: x + (side * half + moved) * scale, y: y + height * (0.4 + 0.6 * share) * scale, height };
      });
    const left = edge(-1);
    const right = edge(1);
    ink.fillStyle(tint, Math.min(1, opacity * strength)).fillPoints([...left, ...[...right].reverse()], true);
    // The light runs down each edge, out of step from one layer to the next.
    for (const side of [left, right])
      for (let i = 1; i < side.length; i++) {
        const lit = Math.max(0, Math.sin(side[i].height * 0.09 - time * 3.4 + layer * 1.7)) ** 4;
        ink.lineStyle(1, glint, Math.min(1, (0.08 + 0.4 * lit) * strength));
        ink.lineBetween(side[i - 1].x, side[i - 1].y, side[i].x, side[i].y);
      }
  });
}
