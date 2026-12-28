import { valleyStart } from "./meridian";

const centerX = 180;
const centerY = 210;
const focalLength = 345;

export function valleyCamera(time: number, descent: number, shipX: number) {
  const transition = Math.sin(Math.PI * descent);
  const pitch = 0.07 + 0.28 * transition;
  const roll = descent * (0.065 * Math.sin((time - valleyStart) * 0.55) + (shipX - centerX) * 0.00025);
  const distance = 445 - 128 * descent;
  const lateral = (shipX - centerX) * (0.09 + 0.02 * descent);
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const cr = Math.cos(roll),
    sr = Math.sin(roll);

  function project(x: number, y: number, height: number) {
    const scale = focalLength / (distance - height * cp - y * sp);
    const u = (x - lateral) * scale;
    const v = (y * cp - height * sp) * scale;
    return { x: centerX + u * cr - v * sr, y: centerY + u * sr + v * cr };
  }

  // Lift a gameplay-space point onto its world plane at `planeHeight`, then project the point `height` above
  // the street on the same vertical line. Everything standing on one spot shares that line, so it moves as one.
  function atHeight(x: number, y: number, planeHeight: number, height: number) {
    const u = (x - centerX) * cr + (y - centerY) * sr;
    const v = -(x - centerX) * sr + (y - centerY) * cr;
    const worldY = (v * (distance - planeHeight * cp) + focalLength * planeHeight * sp) / (focalLength * cp + v * sp);
    const worldX = lateral + (u * (distance - planeHeight * cp - worldY * sp)) / focalLength;
    return project(worldX, worldY, height);
  }

  // The street point under a gameplay-space roof corner.
  const streetBelow = (x: number, y: number, roofHeight: number) => atHeight(x, y, roofHeight, 0);

  return { roll, project, streetBelow, atHeight };
}
