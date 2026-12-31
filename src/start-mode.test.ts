import { describe, expect, it } from "vitest";
import { sceneKeys, startMode } from "./start-mode";

describe("startMode", () => {
  it("opens the title on the game's bare address", () => {
    expect(startMode("")).toBe("title");
    expect(startMode("?")).toBe("title");
  });

  it("opens the title when the address only sets how the game is drawn", () => {
    expect(startMode("?res=1")).toBe("title");
    expect(startMode("?backgrounds=old&parallax=off")).toBe("title");
  });

  it.each(["?encounter=yard", "?loadout=max", "?tune", "?tune=open", "?loadout=max&encounter=boss", "?encounter="])(
    "opens the flight for the playtest link %s",
    (search) => {
      expect(startMode(search)).toBe("flight");
    },
  );

  it("opens the demo for its link, whatever else the link carries", () => {
    expect(startMode("?mode=demo")).toBe("demo");
    expect(startMode("?mode=demo&encounter=port")).toBe("demo");
  });

  it("treats any other mode as no mode", () => {
    expect(startMode("?mode=other")).toBe("title");
    expect(startMode("?mode=other&tune")).toBe("flight");
  });

  it("names the two scenes differently", () => {
    expect(sceneKeys.flight).not.toBe(sceneKeys.title);
  });
});
