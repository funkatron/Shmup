// Draws strokes and lettering (src/title-art.ts describes them) on the title, its menus and over a flight.
import type Phaser from "phaser";
import type { ArtStroke, ArtText } from "./title-art";
import { textLines } from "./vector-font";

const glowAlpha = 0.22;

/** Draws every line's glow and then every line, so no glow dims a line beside it. */
export function drawStrokes(
  graphics: Phaser.GameObjects.Graphics,
  strokes: readonly ArtStroke[],
  texts: ArtText[] = [],
) {
  const lines = [
    ...strokes.map((stroke) => ({ ink: stroke, points: stroke.points })),
    // Whole lines, not single strokes, or the corners of the large letters show gaps.
    ...texts.flatMap((text) => textLines(text.text, text).map((points) => ({ ink: text, points }))),
  ];
  const trace = (points: number[], width: number, color: number, alpha: number) => {
    graphics.lineStyle(width, color, alpha);
    graphics.beginPath();
    graphics.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) graphics.lineTo(points[i], points[i + 1]);
    graphics.strokePath();
  };
  for (const { ink, points } of lines) if (ink.glow) trace(points, ink.glow, ink.color, glowAlpha * ink.opacity);
  for (const { ink, points } of lines) trace(points, ink.width, ink.color, ink.opacity);
}
