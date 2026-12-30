import { describe, expect, it } from "vitest";
import { timelineMarkdown, timelineRows } from "./timeline";
import { passRoster, twinReaperLead } from "./encounters";
import { passSeconds, route, routeSeconds, valleyStart } from "./meridian";
import { valleyObstacles } from "./valley";

const valleyPass = valleyStart / passSeconds;

describe("route timeline", () => {
  it("has one row per pass with its start time and district", () => {
    const rows = timelineRows();
    expect(rows).toHaveLength(route.length);
    expect(rows[0]).toMatchObject({ pass: 0, start: 0, district: "Neon Port" });
    expect(rows[valleyPass]).toMatchObject({ pass: valleyPass, start: valleyStart, district: "Lower Valley" });
  });

  it("reads each pass from the pass script", () => {
    const rows = timelineRows();
    expect(rows[0].enemies).toEqual(["7 scouts (sweep)"]);
    expect(rows[1].enemies).toEqual(["raider"]);
    expect(rows[2].enemies).toEqual(["6 scouts (swoop)", "carrier"]);
    expect(rows[4].enemies).toEqual(["10 scouts (ranks)", "raider", "carrier"]);
    // A Warden's pass may bring another type, and from Arc Reactor on raiders come in pairs.
    expect(rows[12].enemies).toEqual(["Warden patrol", "striker squadron"]);
    expect(rows[29].enemies).toEqual(["raider pair", "striker squadron"]);
  });

  it("marks the empty valley descent, the roof guns and the Reaper", () => {
    const rows = timelineRows();
    expect(rows[valleyPass].enemies).toEqual([]);
    expect(rows[valleyPass].notes).toContain("descent, no new enemies");
    expect(rows[valleyPass + 1].notes).toContain("Reaper arrives");
    expect(rows[valleyPass + 1].enemies).toEqual([]);
    const stalkerPass = rows.findIndex((row) => row.enemies.includes("stalkers"));
    expect(stalkerPass).toBeGreaterThan(valleyPass);
    expect(rows.some((row) => row.enemies.some((enemy) => enemy.startsWith("roof guns")))).toBe(true);
  });

  it("marks the two Reapers about 30 seconds before the Super Warden", () => {
    const rows = timelineRows();
    const marked = rows.filter((row) => row.notes.includes("two Reapers arrive"));
    expect(marked).toHaveLength(1);
    expect(marked[0].start).toBeLessThanOrEqual(routeSeconds - twinReaperLead);
    expect(marked[0].start + passSeconds).toBeGreaterThan(routeSeconds - twinReaperLead);
  });

  it("counts a side tower in every pass it is on screen, not only the pass it enters", () => {
    const rows = timelineRows();
    const tower = valleyObstacles.find(
      (o) =>
        o.kind === "tower" &&
        o.x !== 180 &&
        passRoster(Math.floor(o.entry / passSeconds)).bastions &&
        passRoster(Math.floor(o.entry / passSeconds) + 1).bastions &&
        Math.floor(o.entry / passSeconds) !== Math.floor((o.entry + 5) / passSeconds),
    )!;
    const nextPass = Math.floor(tower.entry / passSeconds) + 1;
    expect(rows[nextPass].enemies.some((enemy) => enemy.startsWith("roof guns"))).toBe(true);
  });

  it("shows the Warden patrol in place of the frigate on its passes", () => {
    const patrolPass = route.findIndex((section) => section.patrol);
    const row = timelineRows()[patrolPass];
    expect(row.enemies).toContain("Warden patrol");
    expect(row.enemies).not.toContain("frigate");
  });

  it("prints a markdown table with a header and a row per pass", () => {
    const lines = timelineMarkdown(timelineRows()).trim().split("\n");
    expect(lines[0]).toMatch(/^\| Pass \| Time \| District \|/);
    expect(lines).toHaveLength(route.length + 2);
    expect(lines[2]).toContain("0:00");
  });
});
