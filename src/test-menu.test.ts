import { describe, expect, it } from "vitest";
import { expectApart, expectDrawable } from "./line-art.test-help";
import { startMode } from "./start-mode";
import {
  isToolPage,
  practiceHref,
  practicePicture,
  practiceRows,
  practiceStart,
  stepPractice,
  testPicture,
  testRows,
  toolPages,
  type Practice,
} from "./test-menu";

/** Every practice the menu can reach, by stepping from where it opens. */
function everyPlace() {
  const places: Practice[] = [practiceStart];
  while (!atMax(places.at(-1)!)) places.push(stepPractice(places.at(-1)!, "district", 1));
  return places;
}
const row = (practice: Practice, id: string) => {
  const found = practiceRows(practice).find((candidate) => candidate.id === id)!;
  if (found.kind !== "value") throw new Error(`${id} has no value`);
  return found;
};
const atMax = (practice: Practice) => row(practice, "district").atMax;

describe("practice", () => {
  it("offers the five districts in route order, then the Super Warden", () => {
    expect(everyPlace().map((place) => row(place, "district").value)).toEqual([
      "NEON PORT",
      "SWITCHYARD",
      "LOWER VALLEY",
      "ARC REACTOR",
      "CROWN GATE",
      "SUPER WARDEN",
    ]);
  });

  it("opens the same addresses as the playtest links", () => {
    expect(everyPlace().map(practiceHref)).toEqual([
      "?encounter=port",
      "?encounter=yard",
      "?encounter=valley",
      "?encounter=reactor",
      "?encounter=crown",
      "?encounter=boss",
    ]);
    const full = stepPractice(practiceStart, "weapons", 1);
    expect(practiceHref(full)).toBe("?encounter=port&loadout=max");
    expect(practiceHref(stepPractice(full, "weapons", -1))).toBe("?encounter=port");
  });

  it("always leads to a flight", () => {
    for (const place of everyPlace()) expect(startMode(practiceHref(place))).toBe("flight");
  });

  it("goes back through the districts as it came", () => {
    const places = everyPlace();
    const back = places.slice(1).map((place) => stepPractice(place, "district", -1));
    expect(back).toEqual(places.slice(0, -1));
  });

  it("stops at both ends of each list", () => {
    expect(row(practiceStart, "district")).toMatchObject({ atMin: true, atMax: false });
    expect(row(practiceStart, "weapons")).toMatchObject({ atMin: true, atMax: false });
    const last = stepPractice(everyPlace().at(-1)!, "weapons", 1);
    expect(row(last, "district")).toMatchObject({ atMin: false, atMax: true });
    expect(row(last, "weapons")).toMatchObject({ atMin: false, atMax: true });
    expect(stepPractice(last, "district", 1)).toEqual(last);
    expect(stepPractice(practiceStart, "district", -1)).toEqual(practiceStart);
  });
});

describe("the test menu", () => {
  it("leads each tool's row to that tool's page", () => {
    const pages = testRows.flatMap(({ id, label }) => (isToolPage(id) ? [[label, toolPages[id]]] : []));
    expect(pages).toEqual([
      ["CONTROLLER TEST", "./controller.html"],
      ["ROUTE TIMELINE", "./timeline.html"],
    ]);
  });
});

describe("the test menu's pictures", () => {
  it("fit, whichever row is chosen and whatever it says", () => {
    const pictures = [
      ...testRows.map((_, index) => testPicture({ index, soundLocked: true })),
      ...everyPlace().map((practice) => practicePicture({ practice, index: 0, soundLocked: true })),
    ];
    for (const { texts } of pictures) {
      expectDrawable(texts);
      expectApart(texts);
    }
  });

  it("say how to leave the demo only beside its row", () => {
    const lines = testRows.map((_, index) => testPicture({ index, soundLocked: false }).texts.length);
    const most = Math.max(...lines);
    expect(testRows.filter((_, index) => lines[index] === most).map(({ id }) => id)).toEqual(["demo"]);
  });
});
