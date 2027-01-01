import { describe, expect, it } from "vitest";
import {
  defaultInitials,
  enterScore,
  highScoreKey,
  initialsSet,
  listLength,
  nameScore,
  presetScores,
  rankOf,
  readScores,
  saveScores,
  scoreCounts,
  scoresKey,
  stillCounts,
  type ScoreEntry,
  type ScoreStorage,
} from "./high-score";

function memoryStorage(initial: Record<string, string> = {}): ScoreStorage & { items: Record<string, string> } {
  const items = { ...initial };
  return {
    items,
    getItem: (key) => items[key] ?? null,
    setItem: (key, value) => void (items[key] = value),
  };
}
const blocked: ScoreStorage = {
  getItem: () => {
    throw new DOMException("denied", "SecurityError");
  },
  setItem: () => {
    throw new DOMException("full", "QuotaExceededError");
  },
};
const entry = (initials: string, score: number): ScoreEntry => ({ initials, score });
const saved = (value: unknown) => memoryStorage({ [scoresKey]: JSON.stringify(value) });

describe("the preset scores", () => {
  it("are ten, highest first, under three drawable characters each", () => {
    expect(presetScores).toHaveLength(listLength);
    const scores = presetScores.map(({ score }) => score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    for (const { initials } of presetScores) {
      expect(initials).toHaveLength(3);
      for (const char of initials) expect(initialsSet).toContain(char);
    }
    expect(defaultInitials).toHaveLength(3);
  });
});

describe("rankOf", () => {
  const three = [entry("AAA", 900), entry("BBB", 500), entry("CCC", 100)];

  it("places a score among those already there, from 0", () => {
    expect(rankOf(three, 1000)).toBe(0);
    expect(rankOf(three, 600)).toBe(1);
    expect(rankOf(three, 50)).toBe(3);
  });

  it("puts a tie below the score that was there first", () => {
    expect(rankOf(three, 500)).toBe(2);
  });

  it("gives no place below the tenth of a full list, or to a score of nothing", () => {
    expect(rankOf(presetScores, presetScores.at(-1)!.score)).toBeUndefined();
    expect(rankOf(presetScores, presetScores.at(-1)!.score + 1)).toBe(listLength - 1);
    expect(rankOf(three, 0)).toBeUndefined();
    expect(rankOf([], 0)).toBeUndefined();
  });
});

describe("enterScore", () => {
  it("keeps ten, and drops the lowest", () => {
    const entered = enterScore(presetScores, entry("EDF", 55000));
    expect(entered).toHaveLength(listLength);
    expect(entered[5]).toEqual(entry("EDF", 55000));
    expect(entered.at(-1)).toEqual(presetScores.at(-2));
  });

  it("leaves the list it was given as it was", () => {
    const before = JSON.stringify(presetScores);
    const entered = enterScore(presetScores, entry("EDF", 999999));
    expect(JSON.stringify(presetScores)).toBe(before);
    expect(entered).not.toBe(presetScores);
    expect(enterScore(presetScores, entry("EDF", 1))).toEqual(presetScores);
  });
});

describe("readScores", () => {
  it("gives the presets when nothing is saved, and saves them", () => {
    const storage = memoryStorage();
    expect(readScores(storage)).toEqual(presetScores);
    expect(JSON.parse(storage.items[scoresKey])).toEqual(presetScores);
  });

  it("brings in the high score saved before there was a list, and leaves it where it was", () => {
    const storage = memoryStorage({ [highScoreKey]: "162100" });
    const scores = readScores(storage);
    expect(scores[0]).toEqual(entry("YOU", 162100));
    expect(scores).toHaveLength(listLength);
    expect(scores.at(-1)).toEqual(presetScores.at(-2));
    expect(storage.items[highScoreKey]).toBe("162100");
    expect(JSON.parse(storage.items[scoresKey])).toEqual(scores);
  });

  it("leaves an earlier high score out when it does not make the list", () => {
    expect(readScores(memoryStorage({ [highScoreKey]: "5000" }))).toEqual(presetScores);
    expect(readScores(memoryStorage({ [highScoreKey]: "lots" }))).toEqual(presetScores);
  });

  it.each([
    ["text that is not JSON", "{oops"],
    ["an object", '{"initials":"AAA","score":5}'],
    ["a number", "7"],
  ])("starts again from the presets on %s", (_, text) => {
    const storage = memoryStorage({ [scoresKey]: text, [highScoreKey]: "162100" });
    expect(readScores(storage)[0]).toEqual(entry("YOU", 162100));
    expect(JSON.parse(storage.items[scoresKey])).toHaveLength(listLength);
  });

  it("drops entries that are not a score with three allowed characters, and sorts the rest", () => {
    const scores = readScores(
      saved([
        entry("AAA", 500),
        entry("BBBB", 900),
        entry("CCC", -5),
        entry("DDD", 1.5),
        { initials: "EEE", score: "800" },
        entry("abc", 850),
        { score: 870 },
        null,
        entry("F 1", 700),
      ]),
    );
    expect(scores).toEqual([entry("F 1", 700), entry("AAA", 500)]);
  });

  it("keeps the ten highest of a longer list, and does not fill up a shorter one", () => {
    const twelve = Array.from({ length: 12 }, (_, i) => entry("AAA", (i + 1) * 100));
    const scores = readScores(saved(twelve));
    expect(scores).toHaveLength(listLength);
    expect(scores[0].score).toBe(1200);
    expect(scores.at(-1)!.score).toBe(300);
    expect(readScores(saved([entry("AAA", 5)]))).toEqual([entry("AAA", 5)]);
  });

  it("gives the presets and saves nothing when storage is blocked or missing", () => {
    expect(readScores(blocked)).toEqual(presetScores);
    expect(readScores(undefined)).toEqual(presetScores);
    expect(saveScores(blocked, presetScores)).toBe(false);
    expect(saveScores(undefined, presetScores)).toBe(false);
  });

  it("round-trips a saved list", () => {
    const storage = memoryStorage();
    const list = [entry("EDF", 12500), entry("A-.", 300)];
    expect(saveScores(storage, list)).toBe(true);
    expect(readScores(storage)).toEqual(list);
  });
});

describe("giving a score its initials", () => {
  it("changes that entry's alone, among others with the same score, and not the list it was given", () => {
    const list = [entry("SUR", 500), entry("AAA", 500), entry("REN", 500)];
    expect(nameScore(list, 1, "EDF")).toEqual([entry("SUR", 500), entry("EDF", 500), entry("REN", 500)]);
    expect(list[1].initials).toBe("AAA");
  });
});

describe("which flights count", () => {
  it("does not count the demo or invulnerable flights", () => {
    expect(scoreCounts({ demo: false, invulnerable: false })).toBe(true);
    expect(scoreCounts({ demo: true, invulnerable: false })).toBe(false);
    expect(scoreCounts({ demo: false, invulnerable: true })).toBe(false);
  });

  it("stops counting a flight for good once it scores while invulnerable", () => {
    let counted = true;
    counted = stillCounts(counted, { demo: false, invulnerable: false });
    expect(counted).toBe(true);
    counted = stillCounts(counted, { demo: false, invulnerable: true });
    counted = stillCounts(counted, { demo: false, invulnerable: false });
    expect(counted).toBe(false);
  });
});
