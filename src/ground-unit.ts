// Where a ground enemy is on the playfield: it stands on the scrolling street, which sways, and is seen by
// the city's camera, so it grows as it nears the pilot (agents/ground-enemies-plan.md).
import { avenueAt, cityScrollSpeed, streetView } from "./scenery";

type Point = { x: number; y: number };

/** A place on the street: `x` across it from the screen's middle, and `y` down it, in world units. */
export type StreetPlace = { x: number; y: number };

/** The street place `x` from the avenue's middle and `y` down it, `elapsed` seconds into the route. */
export const streetPlace = (x: number, y: number, elapsed: number): StreetPlace => ({
  x: avenueAt(elapsed - y / cityScrollSpeed) + x,
  y,
});

/** The camera with the fighter at `shipX`. */
export const streetCamera = (shipX: number) => (x: number, y: number, height: number) => {
  const [sx, sy] = streetView(x, y, height, shipX);
  return { x: sx, y: sy };
};

/** Playfield pixels to a world unit at a place `height` above the street. */
export const streetScale = (y: number, height: number) => 345 / (430 - height - y * 0.3);

/** The heading in the street's plane that shows on the playfield as `angle`, for a gun at `place`. */
export function streetHeading(place: StreetPlace, height: number, angle: number, shipX: number) {
  const camera = streetCamera(shipX);
  const from = camera(place.x, place.y, height);
  const across = camera(place.x + 1, place.y, height);
  const along = camera(place.x, place.y + 1, height);
  const a = { x: across.x - from.x, y: across.y - from.y };
  const b = { x: along.x - from.x, y: along.y - from.y };
  const spread = a.x * b.y - a.y * b.x;
  const to: Point = { x: Math.cos(angle), y: Math.sin(angle) };
  return Math.atan2((a.x * to.y - a.y * to.x) / spread, (to.x * b.y - to.y * b.x) / spread);
}
