import { describe, expect, it } from "vitest";
import { formatFights, formatTable, heavyFights, summarizeRun, type FrameSample, type RunSummary } from "./summary";

const half = 0.5;
/** A frame with nothing going on; each test names only what it is about. */
const frame = (over: Partial<FrameSample> = {}): FrameSample => ({
  shots: 0,
  hitsTaken: 0,
  terrainHits: 0,
  drones: 0,
  heavy: null,
  ...over,
});
const away = (hp: number) => frame({ heavy: { onScreen: false, hp } });
const flying = (hp: number) => frame({ heavy: { onScreen: true, hp } });
const run = (over: Partial<RunSummary> = {}): RunSummary => ({
  peakShots: 0,
  hitsTaken: 0,
  terrainHits: 0,
  dronesLeft: 0,
  fights: [],
  ...over,
});

describe("summarizeRun", () => {
  it("reports the most shots any one frame showed, not the last or the total", () => {
    const samples = [3, 7, 2, 0].map((shots) => frame({ shots }));
    expect(summarizeRun(samples, half).peakShots).toBe(7);
  });

  it("reports the hits and terrain hits counted by the last frame", () => {
    const samples = [frame(), frame({ hitsTaken: 2, terrainHits: 1 }), frame({ hitsTaken: 5, terrainHits: 1 })];
    expect(summarizeRun(samples, half)).toMatchObject({ hitsTaken: 5, terrainHits: 1 });
  });

  it("reports the drones still flying after the last frame, not how many it started with", () => {
    const samples = [4, 4, 2, 1].map((drones) => frame({ drones }));
    expect(summarizeRun(samples, half).dronesLeft).toBe(1);
  });

  it("reports nothing for a run with no frames", () => {
    expect(summarizeRun([], half)).toEqual({ peakShots: 0, hitsTaken: 0, terrainHits: 0, dronesLeft: 0, fights: [] });
  });
});

describe("heavyFights", () => {
  it("times a kill from the frame the target arrives to the frame it is destroyed", () => {
    const samples = [away(0), away(0), flying(100), flying(60), flying(10), away(0), away(0)];
    expect(heavyFights(samples, half)).toEqual([{ seconds: 1.5, killed: true }]);
  });

  it("counts a target whose hit points went below zero as killed", () => {
    expect(heavyFights([flying(40), away(-25)], half)).toEqual([{ seconds: 0.5, killed: true }]);
  });

  it("times each arrival separately", () => {
    const samples = [flying(100), away(0), away(0), flying(100), flying(50), away(0)];
    expect(heavyFights(samples, half)).toEqual([
      { seconds: 0.5, killed: true },
      { seconds: 1, killed: true },
    ]);
  });

  it("reports a target still flying when the run ends as not killed, with its time on screen", () => {
    const samples = [away(0), flying(100), flying(90), flying(80)];
    expect(heavyFights(samples, half)).toEqual([{ seconds: 1.5, killed: false }]);
  });

  it("reports a target that left with hit points remaining as not killed", () => {
    const samples = [flying(100), flying(70), away(70), away(70)];
    expect(heavyFights(samples, half)).toEqual([{ seconds: 1, killed: false }]);
  });

  it("finds no fight where the target never arrives or the run watches none", () => {
    expect(heavyFights([away(0), away(0)], half)).toEqual([]);
    expect(heavyFights([frame(), frame()], half)).toEqual([]);
  });
});

describe("formatFights", () => {
  it("prints a dash where there was no fight, not a zero", () => {
    expect(formatFights([])).toBe("-");
  });

  it("prints a kill time to one decimal place", () => {
    expect(formatFights([{ seconds: 17.0666, killed: true }])).toBe("17.1");
  });

  it("marks a target that was not killed with its time on screen", () => {
    expect(formatFights([{ seconds: 76, killed: false }])).toBe(">76.0");
  });

  it("lists several fights in arrival order", () => {
    const fights = [
      { seconds: 6.25, killed: true },
      { seconds: 36, killed: false },
    ];
    expect(formatFights(fights)).toBe("6.3 >36.0");
  });
});

describe("formatTable", () => {
  const rows = [
    {
      name: "Neon Port",
      seconds: 120,
      target: null,
      runs: [run({ peakShots: 4, hitsTaken: 2, dronesLeft: 1 }), run()],
    },
    {
      name: "Switchyard",
      seconds: 80,
      target: "Warden",
      runs: [
        run({ peakShots: 12, hitsTaken: 10, fights: [{ seconds: 30, killed: true }] }),
        run({ peakShots: 9, hitsTaken: 3, dronesLeft: 4, fights: [{ seconds: 6.5, killed: true }] }),
      ],
    },
  ];

  it("lines the numbers up under each loadout, with dashes where a row has no heavy target", () => {
    expect(formatTable("Parked", ["loadout 1", "loadout 4"], rows)).toBe(
      [
        "Parked",
        "row         sim s  heavy target | loadout 1                  | loadout 4",
        "                                | peak  hits  drones  kill s | peak  hits  drones  kill s",
        "Neon Port     120  -            |    4     2       1  -      |    0     0       0  -",
        "Switchyard     80  Warden       |   12    10       0  30.0   |    9     3       4  6.5",
      ].join("\n"),
    );
  });

  it("formats the same rows the same way every time", () => {
    const first = formatTable("Parked", ["loadout 1", "loadout 4"], rows);
    expect(formatTable("Parked", ["loadout 1", "loadout 4"], rows)).toBe(first);
  });

  it("leaves no trailing spaces", () => {
    const lines = formatTable("Parked", ["loadout 1", "loadout 4"], rows).split("\n");
    expect(lines.filter((line) => line !== line.trimEnd())).toEqual([]);
  });

  it("widens a column for a long cell and keeps the others aligned", () => {
    const wide = [{ ...rows[1], runs: [run({ fights: [{ seconds: 240, killed: false }] }), run()] }];
    const [, groups, columns, row] = formatTable("Weave", ["loadout 1", "loadout 2"], wide).split("\n");
    expect(row.indexOf(">240.0")).toBe(columns.indexOf("kill s"));
    expect(groups.indexOf("| loadout 2")).toBe(row.lastIndexOf("|"));
  });

  it("lists the terrain hits under the table only for the rows that took some", () => {
    const valley = [
      { name: "Neon Port", seconds: 120, target: null, runs: [run({ hitsTaken: 2 }), run()] },
      {
        name: "Lower Valley",
        seconds: 80,
        target: null,
        runs: [run({ hitsTaken: 9, terrainHits: 3 }), run({ hitsTaken: 4 })],
      },
    ];
    const lines = formatTable("Parked", ["loadout 1", "loadout 4"], valley).split("\n");
    expect(lines.at(-1)).toBe("terrain hits within hits: Lower Valley 3, 0");
    expect(formatTable("Parked", ["loadout 1", "loadout 4"], rows)).not.toContain("terrain hits");
  });
});
