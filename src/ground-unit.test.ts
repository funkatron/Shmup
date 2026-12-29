import { describe, expect, it } from "vitest";
import { streetCamera, streetHeading, streetPlace, streetScale } from "./ground-unit";
import { avenueAt, avenueEdges, blockDepth, cityScrollSpeed } from "./scenery";

describe("the street's middle", () => {
  it("runs straight between a block's edges, and on into the next block", () => {
    const blockSeconds = blockDepth / cityScrollSpeed;
    for (const id of [-2, 0, 7, 130]) {
      const [far, near] = avenueEdges(id);
      expect(avenueAt(id * blockSeconds)).toBeCloseTo(far);
      expect(avenueAt((id - 0.5) * blockSeconds)).toBeCloseTo((far + near) / 2);
      expect(avenueAt(id * blockSeconds - 1e-6)).toBeCloseTo(far, 3);
    }
  });
});

describe("a place on the street", () => {
  it("keeps its distance from the middle as the street scrolls under the pilot", () => {
    const first = streetPlace(-150, -300, 100);
    const later = streetPlace(-150, -300 + 2 * cityScrollSpeed, 102);
    expect(later.x).toBeCloseTo(first.x);
  });

  it("looks larger as it nears the pilot, and higher up", () => {
    expect(streetScale(100, 0)).toBeGreaterThan(streetScale(-200, 0));
    expect(streetScale(0, 40)).toBeGreaterThan(streetScale(0, 0));
    const camera = streetCamera(180);
    expect(camera(11, 0, 0).x - camera(10, 0, 0).x).toBeCloseTo(streetScale(0, 0));
  });
});

describe("a gun's heading on the street", () => {
  it("shows on the playfield as the angle it was asked for", () => {
    for (const shipX of [40, 180, 320])
      for (const angle of [0.3, 1.2, Math.PI / 2, 2.6]) {
        const place = { x: -120, y: -80 };
        const heading = streetHeading(place, 20, angle, shipX);
        const camera = streetCamera(shipX);
        const from = camera(place.x, place.y, 20);
        const to = camera(place.x + 0.01 * Math.cos(heading), place.y + 0.01 * Math.sin(heading), 20);
        expect(Math.atan2(to.y - from.y, to.x - from.x)).toBeCloseTo(angle, 2);
      }
  });
});
