import { afterEach, describe, expect, it, vi } from "vitest";
import { browserStorage, readSaved, removeSaved, saveKeys, writeSaved, type SaveStorage } from "./save";

function memoryStorage(): SaveStorage {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, text) => void items.set(key, text),
    removeItem: (key) => void items.delete(key),
  };
}
const refuse = () => {
  throw new DOMException("denied", "SecurityError");
};
const blocked: SaveStorage = { getItem: refuse, setItem: refuse, removeItem: refuse };

describe("saved values", () => {
  it("are read back as written, each under its own key, until removed", () => {
    const storage = memoryStorage();
    expect(readSaved(storage, saveKeys.muted)).toBeNull();
    expect(writeSaved(storage, saveKeys.muted, "true")).toBe(true);
    expect(writeSaved(storage, saveKeys.highScore, "12500")).toBe(true);
    expect(readSaved(storage, saveKeys.muted)).toBe("true");
    expect(removeSaved(storage, saveKeys.muted)).toBe(true);
    expect(readSaved(storage, saveKeys.muted)).toBeNull();
    expect(readSaved(storage, saveKeys.highScore)).toBe("12500");
  });

  it("keep an empty text apart from nothing saved", () => {
    const storage = memoryStorage();
    writeSaved(storage, saveKeys.tuning, "");
    expect(readSaved(storage, saveKeys.tuning)).toBe("");
  });

  it.each([
    ["missing", undefined],
    ["blocked", blocked],
  ])("read as null and report nothing saved when storage is %s", (_, storage) => {
    expect(readSaved(storage, saveKeys.tuning)).toBeNull();
    expect(writeSaved(storage, saveKeys.tuning, "{}")).toBe(false);
    expect(removeSaved(storage, saveKeys.tuning)).toBe(false);
  });

  // A renamed key silently loses every player's saved value, so a rename must be deliberate.
  it("stay under the names already in players' browsers", () => {
    expect(saveKeys).toMatchObject({
      highScore: "surrender.highScore.v1",
      tuning: "shmup.tuning",
      muted: "shmup.muted",
      options: "surrender.options.v1",
    });
  });
});

describe("browserStorage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is the browser's local storage", () => {
    const localStorage = memoryStorage();
    vi.stubGlobal("window", { localStorage });
    expect(browserStorage()).toBe(localStorage);
  });

  it("is nothing where the browser refuses it", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        return refuse();
      },
    });
    expect(browserStorage()).toBeUndefined();
  });
});
