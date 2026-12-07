import { passSeconds, valleyStart } from "./meridian";

const centerX = 180;
export const valleySteeringReturn = valleyStart + 8.5;

export function isValleyFlyIn(time: number) {
  return time >= valleyStart && time < valleyStart + passSeconds;
}
function smoothstep(fraction: number) {
  const t = Math.max(0, Math.min(1, fraction));
  return t * t * (3 - 2 * t);
}

export function valleyDive(time: number) {
  const entry = time - valleyStart;
  return smoothstep((entry - 0.35) / 2.45) * (1 - smoothstep((time - (valleyStart + 4.1)) / (valleySteeringReturn - valleyStart - 4.1)));
}

export function valleyCamera(time: number, descent: number, shipX: number) {
  const transition = Math.sin(Math.PI * descent);
  const dive = valleyDive(time);
  const overheadPitch = 0.07 + 0.28 * transition;
  const pitch = overheadPitch + (0.98 - overheadPitch) * dive;
  const centerY = 210 + 80 * dive;
  const focalLength = 345 + 170 * dive;
  const roll = descent * (0.065 * Math.sin((time - valleyStart) * 0.55) + (shipX - centerX) * 0.00025) - 0.21 * dive;
  const distance = 445 - 128 * descent + 240 * dive;
  const lateral = (shipX - centerX) * (0.09 + 0.02 * descent);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(roll), sr = Math.sin(roll);

  function project(x: number, y: number, height: number) {
    const scale = focalLength / (distance - height * cp - y * sp);
    const u = (x - lateral) * scale;
    const v = (y * cp - height * sp) * scale;
    return { x: centerX + u * cr - v * sr, y: centerY + u * sr + v * cr };
  }

  // Lift a gameplay-space roof corner onto its world plane, then project its base.
  function streetBelow(x: number, y: number, roofHeight: number) {
    const u = (x - centerX) * cr + (y - centerY) * sr;
    const v = -(x - centerX) * sr + (y - centerY) * cr;
    const worldY = (v * (distance - roofHeight * cp) + focalLength * roofHeight * sp)
      / (focalLength * cp + v * sp);
    const worldX = lateral + u * (distance - roofHeight * cp - worldY * sp) / focalLength;
    return project(worldX, worldY, 0);
  }

  return { dive, roll, project, streetBelow };
}
