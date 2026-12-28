import { describe, expect, it } from "vitest";
import { touchesHull } from "./contact";

const hull = { x: 100, y: 200 };
const area = { halfWidth: 20, halfHeight: 8 };
const touches = (x: number, y: number) => touchesHull({ x, y }, hull, area, 6);

describe("touchesHull", () => {
  it("is true inside the hull and out to the radius on each side", () => {
    for (const [x, y] of [
      [100, 200],
      [126, 200],
      [74, 200],
      [100, 214],
      [100, 186],
    ])
      expect(touches(x, y), `${x}, ${y}`).toBe(true);
  });

  it("is false 1 px past the radius on each side", () => {
    for (const [x, y] of [
      [127, 200],
      [73, 200],
      [100, 215],
      [100, 185],
    ])
      expect(touches(x, y), `${x}, ${y}`).toBe(false);
  });
});
