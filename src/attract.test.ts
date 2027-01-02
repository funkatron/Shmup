import { describe, expect, it } from "vitest";
import { AnyInput, attractStart, demoStop, demoStops, stepAttract, type AttractState } from "./attract";

const idle = (state: AttractState, seconds: number) => stepAttract(state, seconds, false);

describe("attract mode", () => {
  it("leaves the title after 20 s with nothing pressed, and not before", () => {
    const waiting = idle(attractStart("title"), 19.9);
    expect(waiting.phase).toBe("title");
    expect(idle(waiting, 0.1)).toEqual(attractStart("demo"));
  });

  // Edward, 2027-01-02: the lessons should not "come right after gameplay"; "separate it ... with going back to the
  // title screen".
  it("goes round: the title, the demo, the high scores, the title again, the lessons, and the title", () => {
    const demo = attractStart("demo");
    expect(idle(demo, 44.9).phase).toBe("demo");
    const score = idle(demo, 45);
    expect(score).toEqual(attractStart("score"));
    expect(idle(score, 7.9).phase).toBe("score");
    const titleAgain = idle(score, 8);
    expect(titleAgain).toEqual(attractStart("titleAgain"));
    expect(idle(titleAgain, 19.9).phase).toBe("titleAgain");
    const lessons = idle(titleAgain, 20);
    expect(lessons).toEqual(attractStart("lessons"));
    expect(idle(lessons, 29.9).phase).toBe("lessons");
    expect(idle(lessons, 30)).toEqual(attractStart("title"));
  });

  it("goes back to the title, its wait begun again, at any press", () => {
    for (const phase of ["title", "demo", "score", "titleAgain", "lessons"] as const)
      expect(stepAttract({ phase, seconds: 7 }, 1, true)).toEqual(attractStart("title"));
  });
});

describe("where the demo opens", () => {
  it("takes its four districts in turn, and then the first again", () => {
    const shown = [0, 1, 2, 3].map(demoStop);
    expect(new Set(shown).size).toBe(4);
    expect(shown).toEqual(demoStops);
    expect(demoStop(4)).toBe(shown[0]);
  });
});

describe("any input", () => {
  const rested = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0, 0, 0] };
  const setup = () => {
    const window = new EventTarget();
    const input = new AnyInput();
    input.listen(window, new AbortController().signal);
    return { window, input };
  };

  it("is a button or the stick of a controller, and nothing when it rests", () => {
    const { input } = setup();
    expect(input.read(undefined)).toBe(false);
    expect(input.read(rested)).toBe(false);
    for (const button of [0, 6, 16])
      expect(input.read({ ...rested, buttons: rested.buttons.map((_, i) => ({ pressed: i === button })) })).toBe(true);
    expect(input.read({ ...rested, axes: [-1, 0, 0, 0] })).toBe(true);
    expect(input.read({ ...rested, axes: [0, 1, 0, 0] })).toBe(true);
    // A stick that does not quite centre must not keep the title up for good.
    expect(input.read({ ...rested, axes: [0.1, -0.1, 0, 0] })).toBe(false);
  });

  it("is a key or a tap since it was last asked, once", () => {
    const { window, input } = setup();
    for (const name of ["keydown", "pointerdown"]) {
      window.dispatchEvent(new Event(name));
      expect(input.read(undefined), name).toBe(true);
      expect(input.read(undefined), name).toBe(false);
    }
  });
});
