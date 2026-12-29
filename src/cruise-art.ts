// How a cruise missile is drawn: a filled dark red hull, nose up, in playfield pixels about its centre.
// Edward, 2026-12-29, from four options: "C but more like a cruise missile" (C was winged, with a solid
// hull and a yellow band), at about twice the old missile's size. So: a long tube with a rounded nose,
// thin straight wings at mid-body, small tail fins and an air intake.
import { cruiseBody, cruiseSpan } from "./cruise-missile";
import { hitLift, lift } from "./hit-flash";

const palette = { edge: 0xff8aa6, hull: 0x7a2036, shade: 0x3a0f1e, light: 0xb23a56, band: 0xf2b13c, intake: 0x12060a };
const lineWidth = 0.9;
/** Room around the hull for its edge line. */
const margin = 1;

/** The texture's size in playfield pixels. */
export const cruiseBox = { w: 2 * (cruiseSpan + margin), h: 2 * (cruiseBody.halfHeight + margin) };

const { halfWidth: side, halfHeight: end } = cruiseBody;
/** Where the rounded nose meets the tube, and where the tube narrows to its nozzle. */
const shoulder = -end + 6;
const taper = end - 3;
const nozzle = side - 1;

/** The right-hand wing and tail fin; the left ones mirror them. Corners as x, y. */
const wing = [side, -2, cruiseSpan, 1, cruiseSpan, 3, side, 2.5];
const fin = [side, end - 7, side + 4.5, end - 3.5, side + 4.5, end - 1.5, side, end - 3];
const intake = [-1.6, 5, 1.6, 5, 1, 9, -1, 9];

const css = (color: number) => "#" + color.toString(16).padStart(6, "0");

/** Paints the missile with its centre at the middle of `cruiseBox`; `flash` lightens it, as when it is hit. */
export function paintCruise(ctx: CanvasRenderingContext2D, flash: boolean) {
  const color = (shown: number) => css(flash ? lift(shown, hitLift.usual) : shown);
  const shape = (corners: readonly number[], fill: number, mirror = 1) => {
    ctx.beginPath();
    for (let i = 0; i < corners.length; i += 2)
      if (i) ctx.lineTo(mirror * corners[i], corners[i + 1]);
      else ctx.moveTo(mirror * corners[i], corners[i + 1]);
    ctx.closePath();
    ctx.fillStyle = color(fill);
    ctx.fill();
  };
  ctx.save();
  ctx.translate(cruiseBox.w / 2, cruiseBox.h / 2);
  ctx.lineJoin = "round";
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = color(palette.edge);
  for (const mirror of [-1, 1])
    for (const surface of [wing, fin]) {
      shape(surface, palette.hull, mirror);
      ctx.stroke();
    }
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-side, shoulder);
    ctx.bezierCurveTo(-side, shoulder - 4, -side / 2, -end, 0, -end);
    ctx.bezierCurveTo(side / 2, -end, side, shoulder - 4, side, shoulder);
    ctx.lineTo(side, taper);
    ctx.lineTo(nozzle, end);
    ctx.lineTo(-nozzle, end);
    ctx.lineTo(-side, taper);
    ctx.closePath();
  };
  ctx.save();
  body();
  ctx.clip();
  // A round tube lit from its left.
  for (const [from, to, fill] of [
    [-side, side, palette.hull],
    [-side + 1, -side + 2.2, palette.light],
    [side - 2, side, palette.shade],
  ]) {
    ctx.fillStyle = color(fill);
    ctx.fillRect(from, -end, to - from, 2 * end);
  }
  ctx.fillStyle = color(palette.band);
  ctx.fillRect(-side, shoulder + 0.5, 2 * side, 2.5);
  ctx.restore();
  shape(intake, palette.intake);
  body();
  ctx.stroke();
  ctx.restore();
}
