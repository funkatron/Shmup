import { describe, expect, it } from "vitest";
import {
  highScoreKey,
  nextHighScore,
  readHighScore,
  saveHighScore,
  scoreCounts,
  stillCounts,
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

describe("high score storage", () => {
  it("round-trips a saved score under its own key", () => {
    const storage = memoryStorage();
    expect(saveHighScore(storage, 12500)).toBe(true);
    expect(storage.items[highScoreKey]).toBe("12500");
    expect(readHighScore(storage)).toBe(12500);
  });

  it.each([
    ["nothing saved", undefined],
    ["text", "lots"],
    ["a negative", "-40"],
    ["a fraction", "12.5"],
    ["infinity", "Infinity"],
  ])("reads %s as 0", (_, saved) => {
    expect(readHighScore(memoryStorage(saved === undefined ? {} : { [highScoreKey]: saved }))).toBe(0);
  });

  it("reads 0 and saves nothing when storage is blocked or missing", () => {
    expect(readHighScore(blocked)).toBe(0);
    expect(saveHighScore(blocked, 100)).toBe(false);
    expect(readHighScore(undefined)).toBe(0);
    expect(saveHighScore(undefined, 100)).toBe(false);
  });
});

describe("nextHighScore", () => {
  it("rises only past the old best, and only when the flight counts", () => {
    expect(nextHighScore(1000, 1200, true)).toBe(1200);
    expect(nextHighScore(1000, 800, true)).toBe(1000);
    expect(nextHighScore(1000, 5000, false)).toBe(1000);
  });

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
