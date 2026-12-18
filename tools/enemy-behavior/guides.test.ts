import { describe, expect, it } from "vitest";
import { measurementGuides, type GuideContext } from "./guides";

const context = (overrides: Partial<GuideContext> = {}): GuideContext => ({
  enemy: "frigate",
  anchor: { x: 180, y: 145 },
  anchors: [{ x: 180, y: 145 }],
  zeroed: { x: 180, y: 145 },
  ship: { x: 180, y: 400 },
  centres: [{ x: 180, share: 1 }],
  ...overrides,
});

describe("measurement guides", () => {
  it("measure a height down from the top edge of the play area", () => {
    const [line, ruler] = measurementGuides("height", "px", { height: 145 }, context());
    expect(line).toMatchObject({ kind: "line", from: { y: 145 }, to: { y: 145 } });
    expect(ruler).toMatchObject({ kind: "measure", from: { y: 0 }, to: { y: 145 } });
  });

  it("measure a dive from the highest point, not from the top edge", () => {
    const guides = measurementGuides("dive", "px", { top: 75, dive: 110 }, context());
    expect(guides.at(-1)).toMatchObject({ kind: "measure", from: { y: 75 }, to: { y: 185 } });
  });

  it("measure the twin Reapers' reach either side of their own lanes, at half the value", () => {
    const twins = context({
      enemy: "reaper",
      centres: [
        { x: 90, share: 0.5 },
        { x: 270, share: 0.5 },
      ],
    });
    const measures = measurementGuides("sweep", "px", { sweep: 100 }, twins).filter(
      (guide) => guide.kind === "measure",
    );
    expect(measures.map((guide) => [guide.from.x, guide.to.x])).toEqual([
      [40, 140],
      [220, 320],
    ]);
  });

  it("centre a fan's spread on the line to the fighter", () => {
    const [wedge] = measurementGuides("fanSpread", "°", { fanSpread: 60 }, context());
    expect(wedge.kind).toBe("wedge");
    if (wedge.kind !== "wedge") return;
    expect((wedge.from + wedge.to) / 2).toBeCloseTo(Math.PI / 2);
    expect(wedge.to - wedge.from).toBeCloseTo(Math.PI / 3);
  });

  it("measure the stalker's pixel spread out from the centre line, beyond its inner offset", () => {
    const measure = measurementGuides("spread", "px", { spread: 60 }, context({ enemy: "stalker" })).find(
      (guide) => guide.kind === "measure",
    );
    expect(measure).toMatchObject({ from: { x: 195 }, to: { x: 255 } });
  });

  it("swing a weave about the ship's weave-free centre, not where the weave has carried it", () => {
    const swung = context({ enemy: "striker", anchor: { x: 210, y: 100 }, zeroed: { x: 180, y: 100 } });
    const [measure] = measurementGuides("weave", "px", { weave: 30 }, swung);
    expect(measure).toMatchObject({ from: { x: 150 }, to: { x: 210 } });
  });

  it("draw a blade's reach around each twin", () => {
    const twins = context({
      enemy: "reaper",
      anchors: [
        { x: 90, y: 120 },
        { x: 270, y: 120 },
      ],
    });
    const circles = measurementGuides("bladeLength", "px", { bladeLength: 145 }, twins);
    expect(circles.map((guide) => guide.kind === "circle" && guide.at.x)).toEqual([90, 270]);
  });

  it("draw the Warden's fear and hold-fire circles around its centre", () => {
    const patrol = context({ enemy: "patrol", anchors: [{ x: 180, y: 100 }] });
    for (const key of ["fearRadius", "holdFireRadius"]) {
      const [circle] = measurementGuides(key, "px", { [key]: 120 }, patrol);
      expect(circle).toMatchObject({ kind: "circle", at: { x: 180, y: 100 }, radius: 120 });
    }
  });

  it("draw nothing for a value that measures no place", () => {
    expect(measurementGuides("interval", "s", { interval: 2 }, context())).toEqual([]);
  });
});
