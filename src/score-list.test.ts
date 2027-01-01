import { describe, expect, it } from "vitest";
import { presetScores, type ScoreEntry } from "./high-score";
import { expectApart, expectDrawable } from "./line-art.test-help";
import { scoreListPicture } from "./score-list";
import { artColor } from "./title-art";

const words = (scores: readonly ScoreEntry[], highlight?: number) =>
  scoreListPicture(scores, highlight).texts.map(({ text }) => text);

describe("the list of high scores", () => {
  it("shows its heading and each place, initials and score, apart", () => {
    const shown = words(presetScores);
    expect(shown).toContain("HI SCORES");
    for (const [i, { initials, score }] of presetScores.entries()) {
      expect(shown).toContain(String(i + 1));
      expect(shown).toContain(initials);
      expect(shown).toContain(String(score).padStart(6, "0"));
    }
    expect(shown).toHaveLength(1 + 3 * presetScores.length);
  });

  it("fits, with the widest entries it can hold", () => {
    const wide: ScoreEntry[] = presetScores.map(() => ({ initials: "WWW", score: 9999999 }));
    const odd: ScoreEntry[] = [
      { initials: "A B", score: 1 },
      { initials: ".-9", score: 20 },
    ];
    for (const scores of [presetScores, wide, odd]) {
      const { texts } = scoreListPicture(scores, 0);
      expectDrawable(texts);
      expectApart(texts);
    }
  });

  it("shows only the entries there are", () => {
    expect(words(presetScores.slice(0, 3))).toHaveLength(1 + 3 * 3);
    expect(words([])).toEqual(["HI SCORES"]);
  });

  it("draws the highlighted row in gold, and no other", () => {
    const gold = (highlight?: number) =>
      scoreListPicture(presetScores, highlight)
        .texts.filter(({ color }) => color === artColor.gold)
        .map(({ text }) => text);
    expect(gold()).toEqual([]);
    expect(gold(3)).toEqual(["4", presetScores[3].initials, "070000"]);
  });

  it("draws first place in white", () => {
    const first = scoreListPicture(presetScores).texts.filter(({ text }) => text === presetScores[0].initials);
    expect(first.map(({ color }) => color)).toEqual([artColor.white]);
  });
});
