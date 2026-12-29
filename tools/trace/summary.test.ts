import { describe, expect, it } from "vitest";
import {
  formatCrowding,
  formatFights,
  formatHeader,
  formatSummary,
  formatTable,
  heavyFights,
  summarizeCrowd,
  summarizeRun,
  summaryNames,
  type CrowdSummary,
  type Fight,
  type FrameSample,
  type RunSummary,
  type SummaryFacts,
  type SummaryRow,
} from "./summary";

const half = 0.5;
/** A frame with nothing going on; each test names only what it is about. */
const frame = (over: Partial<FrameSample> = {}): FrameSample => ({
  shots: 0,
  hitsTaken: 0,
  terrainHits: 0,
  drones: 0,
  heavy: null,
  crowd: { ships: 0, kinds: 0, heavies: 0 },
  ...over,
});
const away = (hp: number, drones = 0) => frame({ drones, heavy: { onScreen: false, hp } });
const flying = (hp: number, drones = 0) => frame({ drones, heavy: { onScreen: true, hp } });
/** A fight with no drones about unless the test says otherwise. */
const fight = (seconds: number, over: Partial<Fight> = {}): Fight => ({
  seconds,
  killed: true,
  dronesAtArrival: 0,
  dronesAtEnd: 0,
  ...over,
});
const noCrowd: CrowdSummary = { peakShips: 0, crowdedShare: 0, peakHeavies: 0, othersAtArrival: [] };
const run = (over: Partial<RunSummary> = {}): RunSummary => ({
  peakShots: 0,
  hitsTaken: 0,
  terrainHits: 0,
  dronesLeft: 0,
  fights: [],
  crowd: noCrowd,
  ...over,
});
const row = (over: Partial<SummaryRow> = {}): SummaryRow => ({
  name: "Neon Port",
  seconds: 120,
  endsAtKill: false,
  target: null,
  runs: [run(), run()],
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
    expect(summarizeRun([], half)).toEqual({
      peakShots: 0,
      hitsTaken: 0,
      terrainHits: 0,
      dronesLeft: 0,
      fights: [],
      crowd: noCrowd,
    });
  });
});

describe("heavyFights", () => {
  it("times a kill from the frame the target arrives to the frame it is destroyed", () => {
    const samples = [away(0), away(0), flying(100), flying(60), flying(10), away(0), away(0)];
    expect(heavyFights(samples, half)).toMatchObject([{ seconds: 1.5, killed: true }]);
  });

  it("counts a target whose hit points went below zero as killed", () => {
    expect(heavyFights([flying(40), away(-25)], half)).toMatchObject([{ seconds: 0.5, killed: true }]);
  });

  it("times each arrival separately", () => {
    const samples = [flying(100), away(0), away(0), flying(100), flying(50), away(0)];
    expect(heavyFights(samples, half)).toMatchObject([
      { seconds: 0.5, killed: true },
      { seconds: 1, killed: true },
    ]);
  });

  it("reports a target still flying when the run ends as not killed, with its time on screen", () => {
    const samples = [away(0), flying(100), flying(90), flying(80)];
    expect(heavyFights(samples, half)).toMatchObject([{ seconds: 1.5, killed: false }]);
  });

  it("reports a target that left with hit points remaining as not killed", () => {
    const samples = [flying(100), flying(70), away(70), away(70)];
    expect(heavyFights(samples, half)).toMatchObject([{ seconds: 1, killed: false }]);
  });

  it("finds no fight where the target never arrives or the run watches none", () => {
    expect(heavyFights([away(0), away(0)], half)).toEqual([]);
    expect(heavyFights([frame(), frame()], half)).toEqual([]);
  });

  it("reports the drones flying when the target arrived and when the fight ended", () => {
    const samples = [away(0, 4), flying(100, 4), flying(60, 3), flying(10, 2), away(0, 2)];
    expect(heavyFights(samples, half)).toMatchObject([{ dronesAtArrival: 4, dronesAtEnd: 2 }]);
  });

  it("reports a first fight already short of the drones the run began with", () => {
    const samples = [away(0, 1), away(0, 0), flying(100, 0), away(0, 0)];
    expect(heavyFights(samples, half)).toMatchObject([{ dronesAtArrival: 0, dronesAtEnd: 0 }]);
  });

  it("counts the drones in the frame the target arrives, not the frame before", () => {
    const samples = [away(0, 4), flying(100, 3), away(0, 3)];
    expect(heavyFights(samples, half)).toMatchObject([{ dronesAtArrival: 3, dronesAtEnd: 3 }]);
  });

  it("reports each fight's own drones, so a later one shows what the earlier one cost", () => {
    const samples = [flying(100, 4), away(0, 3), away(0, 1), flying(100, 1), away(0, 0)];
    expect(heavyFights(samples, half)).toMatchObject([
      { dronesAtArrival: 4, dronesAtEnd: 3 },
      { dronesAtArrival: 1, dronesAtEnd: 0 },
    ]);
  });

  it("reports the drones of the last frame for a target still flying when the run ends", () => {
    const samples = [flying(100, 2), flying(90, 2), flying(80, 1)];
    expect(heavyFights(samples, half)).toMatchObject([{ killed: false, dronesAtArrival: 2, dronesAtEnd: 1 }]);
  });
});

describe("formatFights", () => {
  it("prints a dash where there was no fight, not a zero", () => {
    expect(formatFights([])).toBe("-");
  });

  it("prints a kill time to one decimal place, with the drones that flew the fight", () => {
    expect(formatFights([fight(17.0666, { dronesAtArrival: 4, dronesAtEnd: 4 })])).toBe("17.1@4");
  });

  it("prints a fight with no drones as none, not as a full loadout", () => {
    expect(formatFights([fight(26.9)])).toBe("26.9@0");
  });

  it("prints both counts where drones were lost during the fight", () => {
    expect(formatFights([fight(5.5, { dronesAtArrival: 4, dronesAtEnd: 2 })])).toBe("5.5@4-2");
  });

  it("marks a target that was not killed with its time on screen", () => {
    expect(formatFights([fight(76, { killed: false })])).toBe(">76.0@0");
  });

  it("lists several fights in arrival order", () => {
    const fights = [fight(6.25, { dronesAtArrival: 2, dronesAtEnd: 1 }), fight(36, { killed: false })];
    expect(formatFights(fights)).toBe("6.3@2-1 >36.0@0");
  });
});

describe("formatTable", () => {
  const rows = [
    row({ runs: [run({ peakShots: 4, hitsTaken: 2, dronesLeft: 1 }), run()] }),
    row({
      name: "Switchyard",
      seconds: 80,
      target: "Warden",
      runs: [
        run({ peakShots: 12, hitsTaken: 10, fights: [fight(30, { dronesAtArrival: 1 })] }),
        run({
          peakShots: 9,
          hitsTaken: 3,
          dronesLeft: 4,
          fights: [fight(6.5, { dronesAtArrival: 4, dronesAtEnd: 4 })],
        }),
      ],
    }),
  ];

  it("lines the numbers up under each loadout, with dashes where a row has no heavy target", () => {
    expect(formatTable("Parked", ["loadout 1", "loadout 4"], rows)).toBe(
      [
        "Parked",
        "row         sim s  heavy target | loadout 1                    | loadout 4",
        "                                | peak  hits  drones  kill s   | peak  hits  drones  kill s",
        "Neon Port     120  -            |    4     2       1  -        |    0     0       0  -",
        "Switchyard     80  Warden       |   12    10       0  30.0@1-0 |    9     3       4  6.5@4",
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
    const wide = [{ ...rows[1], runs: [run({ fights: [fight(240, { killed: false })] }), run()] }];
    const [, groups, columns, line] = formatTable("Weave", ["loadout 1", "loadout 2"], wide).split("\n");
    expect(line.indexOf(">240.0@0")).toBe(columns.indexOf("kill s"));
    expect(groups.indexOf("| loadout 2")).toBe(line.lastIndexOf("|"));
  });

  it("prints the seconds of a row that ends at the kill as a limit, not as the seconds flown", () => {
    const boss = row({ name: "Boss", seconds: 240, endsAtKill: true, target: "Super Warden" });
    const [, , , whole, cut] = formatTable("Parked", ["loadout 1", "loadout 4"], [rows[0], boss]).split("\n");
    expect(cut).toContain("Boss       <=240  Super Warden");
    expect(whole).toContain("Neon Port    120  -");
  });

  it("lists the terrain hits under the table only for the rows that took some", () => {
    const valley = [
      row({ runs: [run({ hitsTaken: 2 }), run()] }),
      row({ name: "Lower Valley", seconds: 80, runs: [run({ hitsTaken: 9, terrainHits: 3 }), run({ hitsTaken: 4 })] }),
    ];
    const lines = formatTable("Parked", ["loadout 1", "loadout 4"], valley).split("\n");
    expect(lines.at(-1)).toBe("terrain hits within hits: Lower Valley 3, 0");
    expect(formatTable("Parked", ["loadout 1", "loadout 4"], rows)).not.toContain("terrain hits");
  });
});

const facts: SummaryFacts = {
  commit: "abc1234",
  seed: 20261225,
  frameSeconds: 1 / 60,
  viewport: { width: 834, height: 1112 },
  bossLimitSeconds: 240,
  formation: "Ahead",
  parkedAt: { x: 180, y: 360.04 },
  weave: { speed: 210, reach: 105, left: 75, right: 285 },
};

describe("formatHeader", () => {
  const header = formatHeader(facts);
  const lineAbout = (start: string) => {
    const lines = header.split("\n");
    const first = lines.findIndex((line) => line.startsWith(start));
    const length = lines.slice(first + 1).findIndex((line) => !line.startsWith("  "));
    return first < 0 ? "" : lines.slice(first, length < 0 ? undefined : first + 1 + length).join(" ");
  };

  it("carries the commit, the seed, the frame step and the viewport on one line", () => {
    const line = header.split("\n").find((text) => text.includes("abc1234"));
    expect(line).toContain("commit abc1234");
    expect(line).toContain("seed 20261225");
    expect(line).toContain("frame step 1/60 s");
    expect(line).toContain("834 x 1112");
  });

  it("describes the parked fighter by where it stays", () => {
    const parked = lineAbout(summaryNames.fighters.parked + ":");
    expect(parked).toContain("x 180, y 360");
    expect(parked).toContain("cannon and missile buttons");
  });

  it("describes the weaving fighter by its speed, reach, turning points and period", () => {
    const weaving = lineAbout(summaryNames.fighters.weaving + ":");
    expect(weaving).toContain("210 px/s");
    expect(weaving).toContain("105 px");
    expect(weaving).toContain("x 75 to 285");
    expect(weaving).toContain("every 2 s");
  });

  it("names the drones' formation and says the seed leaves the table unchanged", () => {
    expect(header).toContain("Ahead formation");
    expect(lineAbout("Seed:")).toContain("another seed prints the same table");
  });

  it("explains every column title the table prints", () => {
    const [, lead, groups] = formatTable("Parked", ["loadout 1"], [row({ runs: [run()] })]).split("\n");
    const titles = [lead.split(" | ")[0], groups.split(" | ")[1]].flatMap((titlesLine) =>
      titlesLine.trim().split(/ {2,}/),
    );
    expect(titles).toHaveLength(7);
    expect(titles.filter((title) => !header.includes(title))).toEqual([]);
  });

  it("explains the marks the cells use, quoted as the cells print them", () => {
    const lost = formatFights([fight(9, { killed: false, dronesAtArrival: 2, dronesAtEnd: 1 })]);
    expect(lost).toBe(">9.0@2-1");
    const kill = lineAbout("kill s:");
    for (const mark of [">", "@", "-"]) expect(kill).toContain(`"${mark}"`);
  });

  it("states the limit of a row that ends at the kill the way the table prints it", () => {
    const boss = row({ name: summaryNames.bossRow, seconds: 240, endsAtKill: true });
    expect(formatTable("Parked", ["loadout 1", "loadout 4"], [boss])).toContain("<=240");
    expect(header).toContain('"<=240"');
  });
});

describe("formatSummary", () => {
  const sections = [
    { title: summaryNames.fighters.parked, rows: [row()] },
    { title: summaryNames.fighters.weaving, rows: [row({ name: "Switchyard" })] },
  ];
  const loadouts = [1, 4].map(summaryNames.loadout);

  it("prints the header, then each fighter's table and its crowding table under blank lines", () => {
    const tables = sections.flatMap((section) => [
      formatTable(section.title, loadouts, section.rows),
      formatCrowding(section.title, loadouts, section.rows),
    ]);
    expect(formatSummary(facts, loadouts, sections)).toBe([formatHeader(facts), ...tables].join("\n\n"));
  });

  it("prints the same text for the same flights every time", () => {
    expect(formatSummary(facts, loadouts, sections)).toBe(formatSummary(facts, loadouts, sections));
  });
});

describe("crowding", () => {
  const crowd = (ships: number, kinds: number, heavies = 0) => ({ crowd: { ships, kinds, heavies } });

  it("counts the frames with four or more kinds of ship, and the most ships and heavies at once", () => {
    const samples = [frame(crowd(3, 3)), frame(crowd(9, 4)), frame(crowd(12, 5, 2)), frame(crowd(1, 1, 1))];
    expect(summarizeCrowd(samples)).toMatchObject({ peakShips: 12, crowdedShare: 0.5, peakHeavies: 2 });
  });

  it("counts the other ships flying as each heavy target arrives", () => {
    const out = { onScreen: true, hp: 100 };
    const gone = { onScreen: false, hp: 0 };
    const samples = [
      frame({ heavy: gone, ...crowd(5, 2) }),
      // Its sprite shows before it is inside the playfield, so it is not yet among the ships.
      frame({ heavy: out, ...crowd(7, 2) }),
      frame({ heavy: out, ...crowd(9, 3, 1) }),
      frame({ heavy: gone, ...crowd(4, 1) }),
      frame({ heavy: out, ...crowd(3, 2, 1) }),
    ];
    expect(summarizeCrowd(samples).othersAtArrival).toEqual([7, 2]);
  });

  it("is empty for a flight with no frames", () => {
    expect(summarizeCrowd([])).toEqual(noCrowd);
  });

  it("prints a share, the peaks and the arrivals for each loadout", () => {
    const rows = [
      row({
        runs: [
          run({ crowd: { peakShips: 27, crowdedShare: 0.82, peakHeavies: 1, othersAtArrival: [11, 4] } }),
          run({ crowd: { peakShips: 9, crowdedShare: 0, peakHeavies: 0, othersAtArrival: [] } }),
        ],
      }),
    ];
    const lines = formatCrowding("Weave", ["loadout 1", "loadout 4"], rows).split("\n");
    expect(lines[0]).toBe("Weave, crowding");
    expect(lines[3].split(/[\s|]+/)).toEqual(["Neon", "Port", "82%", "27", "1", "11", "4", "0%", "9", "0", "-"]);
  });
});
