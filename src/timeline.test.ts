import { describe, expect, it } from "vitest";
import { defaultTuning } from "./tuning";
import { timelineMarkdown, timelineRows } from "./timeline";
import { twinReaperLead } from "./encounters";
import { passSeconds, route, routeSeconds, valleyStart } from "./meridian";
import { valleyObstacles } from "./valley";

const valleyPass = valleyStart / passSeconds;

describe("route timeline", () => {
  it("has one row per pass with its start time and district", () => {
    const rows = timelineRows(defaultTuning);
    expect(rows).toHaveLength(route.length);
    expect(rows[0]).toMatchObject({ pass: 0, start: 0, district: "Neon Port" });
    expect(rows[valleyPass]).toMatchObject({ pass: valleyPass, start: valleyStart, district: "Lower Valley" });
  });

  it("reads the opening build-up from the encounter table", () => {
    const rows = timelineRows(defaultTuning);
    expect(rows[0].enemies).toEqual(["light scouts (6)"]);
    expect(rows[2].enemies).toEqual(["light scouts (6)", "carrier"]);
    expect(rows[9].enemies).toContain("full scouts (20)");
    expect(rows[9].enemies).toContain("striker squadron");
  });

  it("follows tuned join passes", () => {
    const rows = timelineRows({ ...defaultTuning, joins: { ...defaultTuning.joins, raider: 0 } });
    expect(rows[0].enemies).toContain("raider");
  });

  it("marks the empty valley descent, the roof guns and the Reaper", () => {
    const rows = timelineRows(defaultTuning);
    expect(rows[valleyPass].enemies).toEqual([]);
    expect(rows[valleyPass].notes).toContain("descent, no new enemies");
    expect(rows[valleyPass + 1].notes).toContain("Reaper arrives");
    const stalkerPass = valleyPass + defaultTuning.joins.valleyStalkers;
    expect(rows[stalkerPass - 1].enemies).not.toContain("stalkers");
    expect(rows[stalkerPass].enemies).toContain("stalkers");
    expect(rows[stalkerPass].enemies.some((enemy) => enemy.startsWith("roof guns"))).toBe(true);
  });

  it("marks the two Reapers about 30 seconds before the Super Warden", () => {
    const rows = timelineRows(defaultTuning);
    const marked = rows.filter((row) => row.notes.includes("two Reapers arrive"));
    expect(marked).toHaveLength(1);
    expect(marked[0].start).toBeLessThanOrEqual(routeSeconds - twinReaperLead);
    expect(marked[0].start + passSeconds).toBeGreaterThan(routeSeconds - twinReaperLead);
  });

  it("counts a side tower in every pass it is on screen, not only the pass it enters", () => {
    const rows = timelineRows(defaultTuning);
    const tower = valleyObstacles.find(
      (o) =>
        o.kind === "tower" &&
        o.x !== 180 &&
        Math.floor(o.entry / passSeconds) >= valleyPass + defaultTuning.joins.valleyStalkers &&
        Math.floor(o.entry / passSeconds) !== Math.floor((o.entry + 5) / passSeconds),
    )!;
    const nextPass = Math.floor(tower.entry / passSeconds) + 1;
    expect(rows[nextPass].enemies.some((enemy) => enemy.startsWith("roof guns"))).toBe(true);
  });

  it("shows the Warden patrol in place of the frigate on its passes", () => {
    const patrolPass = route.findIndex((section) => section.patrol);
    const row = timelineRows(defaultTuning)[patrolPass];
    expect(row.enemies).toContain("Warden patrol");
    expect(row.enemies).not.toContain("frigate");
  });

  it("prints a markdown table with a header and a row per pass", () => {
    const lines = timelineMarkdown(timelineRows(defaultTuning)).trim().split("\n");
    expect(lines[0]).toMatch(/^\| Pass \| Time \| District \|/);
    expect(lines).toHaveLength(route.length + 2);
    expect(lines[2]).toContain("0:00");
  });
});
