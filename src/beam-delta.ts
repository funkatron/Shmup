// Beam weapons leave their shooter as a delta: as wide as the emitter that fires them, flaring
// out to the beam's full width a short way along. Drawing and hit tests share this one profile.

/** The flare of a beam: its width at the muzzle as a share of full width, and how far out it reaches full width. */
export type BeamDelta = { muzzleShare: number; flare: number };

type Point = { x: number; y: number };

/**
 * Hull widths in the Warden drawing: its core diamond spans 14 units of the 104-unit hull
 * (see `warden` in hull-art.ts). The core is the gun, so it sets the beam's muzzle.
 */
export const wardenCoreShare = 14 / 104;

/**
 * How far the Warden's core sits behind its nose tip: the core diamond's centre is 25 units above
 * the tip in the 104-unit-wide drawing. Its beam starts there, under the hull.
 */
export const wardenNoseDepth = 25 / 104;

/**
 * The Reaper's core spans 10 units of its 100-unit airframe (see `drawAirframe` in enemy-art.ts),
 * and its blade comes from the core, under the hull.
 */
export const reaperCoreShare = 10 / 100;

/**
 * A beam `fullWidth` wide fired from an emitter `muzzleWidth` wide, reaching full width `flare`
 * pixels out. An emitter wider than the beam leaves the beam square.
 */
export function beamDelta(muzzleWidth: number, fullWidth: number, flare: number): BeamDelta {
  return { muzzleShare: Math.min(1, Math.max(0, muzzleWidth / fullWidth)), flare: Math.max(0, flare) };
}

/** Width of a beam `fullWidth` wide at `distance` pixels from its muzzle. */
export function beamWidthAt(distance: number, fullWidth: number, delta: BeamDelta) {
  const reach = delta.flare > 0 ? Math.min(1, Math.max(0, distance / delta.flare)) : 1;
  return fullWidth * (delta.muzzleShare + (1 - delta.muzzleShare) * reach);
}

/**
 * Outline of the stretch of a beam between `from` and `to` pixels from its muzzle at `origin`,
 * heading along the unit vector (`dx`, `dy`): one side out, the other side back, ready to fill.
 */
export function beamOutline(
  origin: Point,
  dx: number,
  dy: number,
  from: number,
  to: number,
  fullWidth: number,
  delta: BeamDelta,
): Point[] {
  const stations = [from];
  if (delta.flare > from && delta.flare < to) stations.push(delta.flare);
  stations.push(to);
  const side = (sign: number) =>
    stations.map((d) => {
      const half = (sign * beamWidthAt(d, fullWidth, delta)) / 2;
      return { x: origin.x + dx * d - dy * half, y: origin.y + dy * d + dx * half };
    });
  return [...side(1), ...side(-1).reverse()];
}
