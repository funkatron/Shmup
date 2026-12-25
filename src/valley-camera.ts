import { passSeconds, valleyStart } from "./meridian";

const centerX = 180;
export const valleySteeringReturn = valleyStart + 8.5;

/** The fly-in's lines for the pilot: on the deck's status line, and as a notice on the arcade display. */
export const flyInPrompts = {
  descent: "Lower Valley fly-in",
  brace: "Brace for rooftops · Steer",
};
/** The line to show `time` seconds into the route, if the fly-in is under way. */
export function flyInPrompt(time: number, arriving: boolean): string | undefined {
  if (arriving || !isValleyFlyIn(time)) return undefined;
  return time < valleySteeringReturn ? flyInPrompts.descent : flyInPrompts.brace;
}

export function isValleyFlyIn(time: number) {
  return time >= valleyStart && time < valleyStart + passSeconds;
}
function smoothstep(fraction: number) {
  const t = Math.max(0, Math.min(1, fraction));
  return t * t * (3 - 2 * t);
}

export function valleyDive(time: number) {
  const entry = time - valleyStart;
  return (
    smoothstep((entry - 0.35) / 2.45) *
    (1 - smoothstep((time - (valleyStart + 4.1)) / (valleySteeringReturn - valleyStart - 4.1)))
  );
}

export function valleyFlightPose(time: number) {
  const entry = time - valleyStart;
  const dive = valleyDive(time);
  const orbit = smoothstep((entry - 2.7) / 3.1);
  const thrust = smoothstep((entry - 1.4) / 3.0) * dive;
  const noseDown = 0.82 * smoothstep((entry - 1.75) / 1.85) * dive;
  return {
    yaw: (-1.28 + 1.03 * orbit) * dive,
    pitch: Math.PI / 2 - 1.26 * dive + 0.24 * orbit * dive,
    noseDown,
    thrust,
    roll: (-0.2 + 0.43 * orbit) * dive,
    // Pixels per unit of the fighter model (src/arrival.ts): just under the sprite's size as the dive starts,
    // up to a close-up about 204 px across, the size the old fighter's close-up had.
    scale: 1.48 + 6.37 * dive ** 1.6,
    x: 180 + (28 - 56 * orbit) * dive,
    y: 250 + 42 * orbit * dive,
  };
}

// The camera surges forward on ignition, then eases back to the route's scroll.
export function valleyCameraTravel(time: number) {
  const entry = time - valleyStart;
  return 142 * smoothstep((entry - 2.15) / 2.25) * (1 - smoothstep((time - valleyStart - 4.4) / 4.1));
}

export function valleyCamera(time: number, descent: number, shipX: number) {
  const transition = Math.sin(Math.PI * descent);
  const dive = valleyDive(time);
  const overheadPitch = 0.07 + 0.28 * transition;
  const pitch = overheadPitch + (0.98 - overheadPitch) * dive;
  const orbit = smoothstep((time - valleyStart - 2.7) / 3.1);
  const centerY = 210 + (80 - 42 * orbit) * dive;
  const focalLength = 345 + 170 * dive;
  const roll =
    descent * (0.065 * Math.sin((time - valleyStart) * 0.55) + (shipX - centerX) * 0.00025) +
    valleyFlightPose(time).roll;
  const distance = 445 - 128 * descent + 240 * dive;
  const lateral = (shipX - centerX) * (0.09 + 0.02 * descent) + (38 - 76 * orbit) * dive;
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

  return { dive, roll, travel: valleyCameraTravel(time), project, streetBelow, atHeight };
}
