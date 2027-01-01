import { describe, expect, it } from "vitest";
import { expectApart, expectDrawable } from "./line-art.test-help";
import { newFlightStats } from "./run-state";
import { linesShown, tallyChoices, tallyLines, tallyPicture, tallySeconds, type TallyResult } from "./tally";

const result = (over: Partial<TallyResult> = {}): TallyResult => ({
  end: "lost",
  score: 0,
  stats: newFlightStats(),
  lifeBonus: 0,
  continuesUsed: 0,
  ...over,
});
const read = (over: Partial<TallyResult>) => tallyLines(result(over)).map(({ label, value }) => [label, value]);

describe("the tally's lines", () => {
  it("count a cleared run with two lives left", () => {
    const stats = { ...newFlightStats(), kills: 212, fired: 800, hits: 300 };
    expect(read({ end: "cleared", score: 228050, lifeBonus: 10000, stats })).toEqual([
      ["SCORE", "228050"],
      ["LIFE BONUS", "10000"],
      ["DESTROYED", "212"],
      ["ACCURACY", "38%"],
    ]);
  });

  it("count a lost run that was continued once, with nothing fired", () => {
    expect(read({ score: 400, continuesUsed: 1 })).toEqual([
      ["SCORE", "000400"],
      ["DESTROYED", "0"],
      ["ACCURACY", "-"],
      ["CONTINUES", "1"],
    ]);
  });

  it("end with the new high score for first place, and the place for the others", () => {
    expect(read({ rank: 0 }).at(-1)).toEqual(["NEW HI SCORE", ""]);
    expect(read({ rank: 6 }).at(-1)).toEqual(["RANK", "7"]);
    expect(read({ rank: 9 }).at(-1)).toEqual(["RANK", "10"]);
    expect(read({}).flat()).not.toContain("NEW HI SCORE");
    expect(read({}).flat()).not.toContain("RANK");
  });
});

describe("the tally's choices", () => {
  const ids = (...args: Parameters<typeof tallyChoices>) => tallyChoices(...args).map(({ id }) => id);

  it("offer a flight from the title a new one and the title, and a lost run its continue first", () => {
    expect(ids("lost", true, false)).toEqual(["continue", "again", "title", "details"]);
    expect(ids("lost", false, false)).toEqual(["again", "title", "details"]);
    expect(ids("cleared", true, false)).toEqual(["again", "title", "details"]);
  });

  it("offer a playtest link's flight the same link again, and no title", () => {
    expect(ids("lost", true, true)).toEqual(["continue", "link", "details"]);
    expect(ids("lost", false, true)).toEqual(["link", "details"]);
    expect(ids("cleared", true, true)).toEqual(["link", "details"]);
  });
});

describe("the tally's picture", () => {
  const full = result({
    end: "cleared",
    score: 999999,
    lifeBonus: 25000,
    continuesUsed: 12,
    rank: 0,
    stats: { ...newFlightStats(), kills: 9999, fired: 1, hits: 1 },
  });

  it("brings its lines in one at a time, and then the choices", () => {
    const lines = tallyLines(full);
    expect(linesShown(0)).toBe(1);
    expect(linesShown(0.25)).toBe(2);
    expect(linesShown(tallySeconds(lines) - 0.01)).toBe(lines.length);
    const choices = tallyChoices("lost", true, false);
    const at = (seconds: number) =>
      tallyPicture({ end: "lost", lines, choices, index: 0, seconds }).texts.map(({ text }) => text);
    expect(at(0)).toContain("SCORE");
    expect(at(0)).not.toContain("LIFE BONUS");
    expect(at(tallySeconds(lines) - 0.01)).toContain("NEW HI SCORE");
    expect(at(tallySeconds(lines) - 0.01)).not.toContain("PLAY AGAIN");
    expect(at(tallySeconds(lines))).toContain("PLAY AGAIN");
    expect(at(tallySeconds(lines))).toContain("25000");
  });

  it("fits with every line and every choice", () => {
    for (const end of ["lost", "cleared"] as const) {
      const choices = tallyChoices("lost", true, false);
      const { texts } = tallyPicture({ end, lines: tallyLines(full), choices, index: 0, seconds: 60 });
      expectDrawable(texts);
      expectApart(texts);
    }
  });
});
